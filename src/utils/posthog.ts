import posthog from "posthog-js";
import type { User } from "@supabase/supabase-js";
import { isVerifiedUser, supabase } from "@/lib/supabase";

const POSTHOG_API_KEY = import.meta.env.VITE_POSTHOG_API_KEY;
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST;
const IDENTITY_FUNCTION_URL =
  import.meta.env.VITE_NEON_POSTHOG_IDENTITY_FUNCTION_URL || "";

let initialized = false;
let authRevision = 0;
let activeUserId: string | null = null;
let activeUser: User | null = null;
let pendingUserId: string | null = null;
let posthogSessionActive = false;
let conversationsControlFailed = false;
let visibilityPoll: number | null = null;
let visibilityTimeout: number | null = null;

const setWidgetContainerVisibility = (visible: boolean) => {
  if (typeof document === "undefined") return;
  const container = document.getElementById("ph-conversations-widget-container");
  if (container) container.style.display = visible ? "" : "none";
};

const setConversationsWidgetVisibility = (visible: boolean) => {
  const conversations = posthog.conversations;
  if (!conversations || conversationsControlFailed) {
    setWidgetContainerVisibility(visible);
    return;
  }

  try {
    if (visible) {
      conversations.show();
    } else {
      conversations.hide();
    }
  } catch (error) {
    conversationsControlFailed = true;
    console.error("PostHog Conversations visibility control failed; using DOM fallback:", error);
    setWidgetContainerVisibility(visible);
  }
};

const updateWidgetVisibility = () => {
  const conversations = posthog.conversations;
  if (!conversations?.isAvailable()) return false;

  setConversationsWidgetVisibility(Boolean(activeUserId && conversations.isVisible()));
  return true;
};

const scheduleWidgetVisibilityUpdate = () => {
  if (
    !posthog.__loaded ||
    updateWidgetVisibility() ||
    typeof window === "undefined" ||
    visibilityPoll !== null
  ) {
    return;
  }

  visibilityPoll = window.setInterval(() => {
    if (updateWidgetVisibility()) {
      window.clearInterval(visibilityPoll!);
      window.clearTimeout(visibilityTimeout!);
      visibilityPoll = null;
      visibilityTimeout = null;
    }
  }, 100);
  visibilityTimeout = window.setTimeout(() => {
    if (visibilityPoll !== null) window.clearInterval(visibilityPoll);
    visibilityPoll = null;
    visibilityTimeout = null;
  }, 30_000);
};

export const hidePostHogSupportWidget = () => {
  authRevision += 1;
  activeUserId = null;
  pendingUserId = null;
  setConversationsWidgetVisibility(false);
  setWidgetContainerVisibility(false);

  if (posthog.__loaded && posthogSessionActive) {
    posthog.reset();
    posthogSessionActive = false;
  }

  if (typeof window !== "undefined" && window.posthog && window.posthog !== posthog) {
    setWidgetContainerVisibility(false);
    try {
      window.posthog.reset?.();
    } catch (error) {
      console.error("Unable to reset the previous PostHog instance:", error);
    }
  }

  scheduleWidgetVisibilityUpdate();
};

const getIdentity = async (
  accessToken: string,
): Promise<{ distinctId: string; hash: string } | null> => {
  if (!IDENTITY_FUNCTION_URL) return null;

  const response = await fetch(`${IDENTITY_FUNCTION_URL}/identity`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) {
    throw new Error(`PostHog identity request failed (${response.status}).`);
  }

  const identity = (await response.json()) as {
    distinctId?: unknown;
    hash?: unknown;
  };
  if (typeof identity.distinctId !== "string" || typeof identity.hash !== "string") {
    throw new Error("PostHog identity function returned an invalid response.");
  }
  return { distinctId: identity.distinctId, hash: identity.hash };
};

// Links events and errors to the Supabase user id; email and name are person properties.
const identifyUser = (user: User) => {
  // A persisted cookie can still hold another account (e.g. its session expired).
  if (
    posthog.get_property("$user_state") === "identified" &&
    posthog.get_distinct_id() !== user.id
  ) {
    posthog.reset();
  }

  const name = user.user_metadata?.name || user.user_metadata?.full_name;
  posthog.identify(user.id, {
    ...(user.email && { email: user.email }),
    ...(name && { name }),
  });
  posthogSessionActive = true;
};

export const updatePostHogUser = async (user: User | null) => {
  if (
    isVerifiedUser(user) &&
    user &&
    (activeUserId === user.id || pendingUserId === user.id)
  ) {
    scheduleWidgetVisibilityUpdate();
    return;
  }

  const revision = ++authRevision;

  if (!isVerifiedUser(user)) {
    hidePostHogSupportWidget();
    return;
  }

  activeUserId = null;
  pendingUserId = user?.id ?? null;
  setConversationsWidgetVisibility(false);
  if (posthog.__loaded && posthogSessionActive) {
    posthog.reset();
    posthogSessionActive = false;
  }

  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session?.access_token || !user || session.user.id !== user.id) {
      if (revision === authRevision) pendingUserId = null;
      return;
    }

    const { data: { user: confirmedUser }, error: userError } =
      await supabase.auth.getUser(session.access_token);
    if (userError) throw userError;
    if (
      revision !== authRevision ||
      !confirmedUser ||
      confirmedUser.id !== user.id ||
      !isVerifiedUser(confirmedUser)
    ) {
      if (revision === authRevision) pendingUserId = null;
      return;
    }

    activeUserId = confirmedUser.id;
    activeUser = confirmedUser;
    scheduleWidgetVisibilityUpdate();
    let identity: { distinctId: string; hash: string } | null = null;
    try {
      identity = await getIdentity(session.access_token);
      if (identity && identity.distinctId !== confirmedUser.id) {
        throw new Error("PostHog identity function returned a different user.");
      }
    } catch (error) {
      console.error("Unable to load verified PostHog identity:", error);
      identity = null;
    }

    if (revision !== authRevision || activeUserId !== confirmedUser.id) return;
    pendingUserId = null;

    if (!POSTHOG_API_KEY) {
      if (import.meta.env.DEV) {
        // Caught below, so it is reported loudly without breaking the app.
        throw new Error(
          "VITE_POSTHOG_API_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_API_KEY is configured",
        );
      }
      scheduleWidgetVisibilityUpdate();
      return;
    }

    if (posthog.__loaded) {
      if (confirmedUser) identifyUser(confirmedUser);
      scheduleWidgetVisibilityUpdate();
      return;
    }

    if (initialized) return;

    const initConfig = {
      ...(POSTHOG_HOST && { api_host: POSTHOG_HOST }),
      ui_host: "https://us.posthog.com",
      persistence: "cookie" as const,
      cookie_domain: ".simicodes.xyz",
      cross_subdomain_cookie: true,
      // Sends uncaught errors and unhandled promise rejections to Error Tracking.
      capture_exceptions: true,
      debug: import.meta.env.DEV,
      ...(identity && {
        identity_distinct_id: identity.distinctId,
        identity_hash: identity.hash,
      }),
      loaded: () => {
        if (!activeUserId) {
          posthog.reset();
          posthogSessionActive = false;
        } else if (activeUser) {
          identifyUser(activeUser);
        }
        scheduleWidgetVisibilityUpdate();
      },
    };

    const clearBadPostHogConversationState = () => {
      if (typeof window === "undefined") return;
      try {
        for (const key of Object.keys(localStorage)) {
          if (!key.startsWith("ph_")) continue;
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          const ticketId = parsed?.conversations_ticket_id ?? parsed?.ticket_id;
          if (typeof ticketId === "string" && ticketId.includes("-0000-")) {
            console.warn("Clearing bad PostHog conversation state:", ticketId);
            localStorage.removeItem(key);
          }
        }
      } catch {
        // ignore
      }
    };

    clearBadPostHogConversationState();
    window.posthog = posthog;
    posthog.init(POSTHOG_API_KEY, initConfig);
    initialized = true;
    posthogSessionActive = true;
  } catch (error) {
    console.error("Unable to initialize PostHog:", error);
    if (revision === authRevision) {
      pendingUserId = null;
      activeUserId = null;
      hidePostHogSupportWidget();
    }
  }
};

if (typeof window !== "undefined" && window.posthog && window.posthog !== posthog) {
  window.posthog.conversations?.hide?.();
  window.posthog.reset?.();
}

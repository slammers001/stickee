import posthog from "posthog-js";
import type { User } from "@supabase/supabase-js";
import { isVerifiedUser, supabase } from "@/lib/supabase";

const POSTHOG_API_KEY = import.meta.env.VITE_POSTHOG_API_KEY;
const IDENTITY_FUNCTION_URL =
  import.meta.env.VITE_NEON_POSTHOG_IDENTITY_FUNCTION_URL || "";

let initialized = false;
let authRevision = 0;
let activeUserId: string | null = null;
let activeIdentityId: string | null = null;
let activeIdentity: { distinctId: string; hash: string } | null = null;
let pendingUserId: string | null = null;
let posthogSessionActive = false;
let visibilityPoll: number | null = null;
let visibilityTimeout: number | null = null;

const updateWidgetVisibility = () => {
  const conversations = posthog.conversations;
  if (!conversations?.isLoaded()) return false;

  if (activeUserId && conversations.isEnabled()) {
    conversations.enable();
  } else {
    conversations.disable();
  }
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
  activeIdentity = null;
  posthog.conversations?.disable();

  if (posthog.__loaded && posthogSessionActive) {
    posthog.reset();
    activeIdentityId = null;
    posthogSessionActive = false;
  }

  if (typeof window !== "undefined" && window.posthog && window.posthog !== posthog) {
    window.posthog.conversations?.disable?.();
    window.posthog.reset?.();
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

export const updatePostHogUser = async (user: User | null) => {
  if (
    isVerifiedUser(user) &&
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
  pendingUserId = user.id;
  activeIdentity = null;
  posthog.conversations?.disable();
  if (posthog.__loaded && posthogSessionActive) {
    posthog.reset();
    activeIdentityId = null;
    posthogSessionActive = false;
  }

  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session?.access_token || session.user.id !== user.id) {
      if (revision === authRevision) pendingUserId = null;
      return;
    }

    const { data: { user: confirmedUser }, error: userError } =
      await supabase.auth.getUser(session.access_token);
    if (userError) throw userError;
    if (
      revision !== authRevision ||
      confirmedUser.id !== user.id ||
      !isVerifiedUser(confirmedUser)
    ) {
      if (revision === authRevision) pendingUserId = null;
      return;
    }

    activeUserId = confirmedUser.id;
    scheduleWidgetVisibilityUpdate();
    let identity: { distinctId: string; hash: string } | null = null;
    try {
      identity = await getIdentity(session.access_token);
      if (identity && identity.distinctId !== confirmedUser.id) {
        throw new Error("PostHog identity function returned a different user.");
      }
    } catch (error) {
      console.error("Unable to load verified PostHog identity:", error);
    }

    if (revision !== authRevision || activeUserId !== confirmedUser.id) return;
    pendingUserId = null;
    activeIdentity = identity;

    if (!POSTHOG_API_KEY) {
      scheduleWidgetVisibilityUpdate();
      return;
    }

    if (posthog.__loaded) {
      if (identity && activeIdentityId !== identity.distinctId) {
        posthog.identify(identity.distinctId);
        activeIdentityId = identity.distinctId;
      }
      posthogSessionActive = true;
      scheduleWidgetVisibilityUpdate();
      return;
    }

    if (initialized) return;

    const initConfig = {
      api_host: "https://us.i.posthog.com",
      ui_host: "https://us.posthog.com",
      persistence: "cookie" as const,
      cookie_domain: ".simicodes.xyz",
      cross_subdomain_cookie: true,
      debug: import.meta.env.DEV,
      ...(identity && {
        identity_distinct_id: identity.distinctId,
        identity_hash: identity.hash,
      }),
      loaded: () => {
        if (!activeUserId) {
          posthog.reset();
          activeIdentityId = null;
          posthogSessionActive = false;
        } else if (activeIdentity) {
          if (identity?.distinctId !== activeIdentity.distinctId) {
            posthog.identify(activeIdentity.distinctId);
          }
          activeIdentityId = activeIdentity.distinctId;
          posthogSessionActive = true;
        }
        scheduleWidgetVisibilityUpdate();
      },
    };

    window.posthog = posthog;
    posthog.init(POSTHOG_API_KEY, initConfig);
    initialized = true;
    posthogSessionActive = true;
    activeIdentityId = identity?.distinctId ?? null;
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
  window.posthog.conversations?.disable?.();
  window.posthog.reset?.();
}

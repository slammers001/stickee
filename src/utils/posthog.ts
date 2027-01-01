import { supabase } from "@/lib/supabase";

const POSTHOG_API_KEY = import.meta.env.VITE_POSTHOG_API_KEY;
const IDENTITY_FUNCTION_URL =
  import.meta.env.VITE_NEON_POSTHOG_IDENTITY_FUNCTION_URL || "";

let initialized = false;
let initializing: Promise<void> | null = null;

const posthogBootstrap = `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group identifyGroup resetGroup setGroupPropertyOnce getGroupProperty getGroupProperties".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);`;

const getIdentity = async (): Promise<{ distinctId: string; hash: string } | null> => {
  if (!IDENTITY_FUNCTION_URL) return null;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return null;

  const response = await fetch(`${IDENTITY_FUNCTION_URL}/identity`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}` },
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

export const initializePostHog = async () => {
  if (initialized || !POSTHOG_API_KEY) return;
  if (initializing) return initializing;

  initializing = (async () => {
    let identity: { distinctId: string; hash: string } | null;
    try {
      identity = await getIdentity();
    } catch (error) {
      console.error("Unable to load verified PostHog identity:", error);
      return;
    }
    if (!identity) return;

    const script = document.createElement("script");
    script.textContent = `
      ${posthogBootstrap}
      window.posthog?.init(${JSON.stringify(POSTHOG_API_KEY)}, {
        api_host: 'https://stickee.simicodes.xyz/ingest',
        ui_host: 'https://us.posthog.com',
        persistence: 'cookie',
        cookie_domain: '.simicodes.xyz',
        cross_subdomain_cookie: true,
        debug: ${import.meta.env.DEV},
        identity_distinct_id: ${JSON.stringify(identity.distinctId)},
        identity_hash: ${JSON.stringify(identity.hash)}
      });
    `;
    document.head.appendChild(script);
    initialized = true;
  })();

  try {
    await initializing;
  } finally {
    initializing = null;
  }
};

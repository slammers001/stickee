import { createHmac } from "node:crypto";
import { logPostHog } from "../posthogLogs";

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || "";
const IDENTITY_SECRET = process.env.POSTHOG_IDENTITY_VERIFICATION_SECRET || "";

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !IDENTITY_SECRET) {
  throw new Error(
    "VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and POSTHOG_IDENTITY_VERIFICATION_SECRET are required by the PostHog identity function",
  );
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Access-Control-Allow-Headers": "authorization,content-type",
  "Access-Control-Max-Age": "86400",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST" || new URL(request.url).pathname !== "/identity") {
      return json({ error: "not found" }, 404);
    }

    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return json({ error: "unauthorized" }, 401);
    }

    let response: Response;
    try {
      response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { Authorization: authorization, apikey: SUPABASE_ANON_KEY },
      });
    } catch {
      logPostHog("error", "identity user lookup failed");
      return json({ error: "unable to verify user" }, 502);
    }
    if (!response.ok) {
      logPostHog("warn", "identity request rejected", { status: response.status });
      return json({ error: "unauthorized" }, 401);
    }

    const user = (await response.json()) as {
      id?: string;
      email?: string;
      email_confirmed_at?: string | null;
      user_metadata?: { is_guest?: boolean };
    };
    const isGuest =
      user.user_metadata?.is_guest === true ||
      (user.email ?? "").endsWith("@guest.stickee.local");
    if (!user.id || !user.email_confirmed_at || isGuest) {
      return json({ error: "verified account required" }, 403);
    }

    const hash = createHmac("sha256", IDENTITY_SECRET)
      .update(user.id)
      .digest("hex");
    logPostHog("info", "identity hash issued");
    return json({ distinctId: user.id, hash });
  },
};

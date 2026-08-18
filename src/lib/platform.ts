// The only module that talks to the EQU AI Platform.
//
// This runs in the browser, so VITE_EQU_AI_PLATFORM_API_KEY is compiled into
// the bundle and is readable by anyone who loads the page. That is deliberate
// and only tolerable with a throwaway staging key — see README
// "Security posture".
import type { CreateSessionResponse, EquApiResponse } from "@/dtos";

const PRODUCTION_PLATFORM_URL = "https://api.equ.ai";

const urlOverride = (import.meta.env.VITE_EQU_AI_PLATFORM_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

export const PLATFORM_URL = urlOverride || PRODUCTION_PLATFORM_URL;

export const IS_PRODUCTION_PLATFORM = PLATFORM_URL === PRODUCTION_PLATFORM_URL;

const API_KEY = (import.meta.env.VITE_EQU_AI_PLATFORM_API_KEY ?? "").trim();

const PLATFORM_FETCH_TIMEOUT_MS = 10_000;

// Optional override for the learner-webapp host. The origin of the
// platform-issued conversation_url is swapped while its path and query (the
// nonce credential) are preserved.
const learnerWebappOverride = (
  import.meta.env.VITE_LEARNER_WEBAPP_URL ?? ""
).trim();

export function resolveConversationUrl(conversationUrl: string): string {
  if (!learnerWebappOverride) return conversationUrl;
  try {
    const target = new URL(conversationUrl);
    const replacement = new URL(learnerWebappOverride);
    target.protocol = replacement.protocol;
    target.host = replacement.host;
    return target.toString();
  } catch {
    return conversationUrl;
  }
}

export type CreateSessionInput = {
  scenarioId: string;
  userId: string;
};

// EQU session bootstrap: scenario_id selects the platform flow; the returned
// nonce is the one-time credential the browser embeds in the learner-webapp
// iframe URL to authenticate the conversation.
export async function createSession({
  scenarioId,
  userId,
}: CreateSessionInput): Promise<CreateSessionResponse> {
  if (!API_KEY) {
    throw new Error(
      "VITE_EQU_AI_PLATFORM_API_KEY is not set — rebuild with it in .env.<mode>",
    );
  }
  // Hard stop rather than a documented rule: the key is public, so pointing
  // this harness at production would publish a production credential.
  if (IS_PRODUCTION_PLATFORM) {
    throw new Error(
      "Refusing to run against api.equ.ai — this app publishes its API key. " +
        "Set VITE_EQU_AI_PLATFORM_URL to a staging host.",
    );
  }

  const response = await fetch(`${PLATFORM_URL}/v1/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      scenario_id: scenarioId,
      user_id: userId,
      // Send `false` for real sessions; required by the platform.
      dummy_intella: false,
    }),
    signal: AbortSignal.timeout(PLATFORM_FETCH_TIMEOUT_MS),
  });

  let body: EquApiResponse<CreateSessionResponse>;
  try {
    body = await response.json();
  } catch {
    throw new Error(
      `Platform returned a non-JSON response (HTTP ${response.status})`,
    );
  }

  if (body.status === "OK" && body.result) {
    // Narrow runtime check on the one field the iframe depends on, rather than
    // full schema validation — a shape drift elsewhere shouldn't fail a run.
    if (!body.result.conversation_url) {
      throw new Error("Platform returned a session with no conversation_url");
    }
    return {
      ...body.result,
      conversation_url: resolveConversationUrl(body.result.conversation_url),
    };
  }

  throw new Error(
    body.errorMessage || `Failed to create session (HTTP ${response.status})`,
  );
}

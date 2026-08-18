// The automation contract. Each stress-test VM drives one browser per
// conversation and encodes that run entirely in the URL — see README
// "URL parameters". The two fields are also editable in the UI so an engineer
// can drive a one-off run by hand.

// Mirrors langx-backend's own constraint on user_id
// (src/routes/v1/sessions/sessions.domain.ts) — it gets concatenated into
// session_user_<userId>@users.equ.ai, so anything outside this set is rejected.
export const USER_ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

const DEFAULT_SCENARIO_ID =
  import.meta.env.VITE_DEFAULT_SCENARIO_ID?.trim() ||
  "develop/con-school-10min-gemini-1";

export type RunParams = {
  userId: string;
  scenarioId: string;
  autostart: boolean;
};

export function generateUserId(): string {
  // crypto.randomUUID needs a secure context — true for https and localhost,
  // but fall back rather than crash if the harness is served some other way.
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Array.from({ length: 4 }, () =>
          Math.floor(Math.random() * 0xffffffff)
            .toString(16)
            .padStart(8, "0"),
        ).join("-");
  return `stress-${suffix}`;
}

export function readRunParams(
  search: string = window.location.search,
): RunParams {
  const params = new URLSearchParams(search);

  const rawUserId = params.get("userId")?.trim() ?? "";
  const userId = USER_ID_PATTERN.test(rawUserId) ? rawUserId : generateUserId();
  if (rawUserId && userId !== rawUserId) {
    console.warn(
      `[runParams] userId "${rawUserId}" is not ${USER_ID_PATTERN} — using "${userId}"`,
    );
  }

  const scenarioId = params.get("scenario")?.trim() || DEFAULT_SCENARIO_ID;
  const autostart = params.get("autostart") === "1";

  return { userId, scenarioId, autostart };
}

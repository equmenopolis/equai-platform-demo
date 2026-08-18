// The automation contract. Each stress-test VM drives one browser per
// conversation and encodes that run entirely in the URL — see README
// "URL parameters".

// Mirrors langx-backend's own constraint on user_id
// (src/routes/v1/sessions/sessions.domain.ts) — it gets concatenated into
// session_user_<userId>@users.equ.ai, so anything outside this set is rejected.
const USER_ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

export type RunParams = {
  userId: string;
  /** Raw `scenario` value; the caller resolves it against its scenario list. */
  scenarioId: string | null;
  autostart: boolean;
};

function randomUserId(): string {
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

export function readRunParams(search: string = window.location.search): RunParams {
  const params = new URLSearchParams(search);

  const rawUserId = params.get("userId")?.trim() ?? "";
  const userId = USER_ID_PATTERN.test(rawUserId) ? rawUserId : randomUserId();
  if (rawUserId && userId !== rawUserId) {
    console.warn(
      `[runParams] userId "${rawUserId}" is not ${USER_ID_PATTERN} — using "${userId}"`,
    );
  }

  const scenarioId = params.get("scenario")?.trim() || null;
  const autostart = params.get("autostart") === "1";

  return { userId, scenarioId, autostart };
}

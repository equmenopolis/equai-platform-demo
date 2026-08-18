import { IS_PRODUCTION_PLATFORM } from "./platform";

export interface DemoScenario {
  id: string;
  label: string;
  description: string;
  producesResults: boolean;
}

const DEFAULT_SCENARIOS: readonly DemoScenario[] = [
  {
    id: "conversation-school-10min-6",
    label: "Free conversation",
    description: "An open, unscored practice conversation with InteLLA.",
    producesResults: false,
  },
  {
    id: "speaking-test-2",
    label: "Speaking test",
    description:
      "Measures the ability to maintain a spontaneous conversation, scored on the seven-point CEFR scale.",
    producesResults: true,
  },
  {
    id: "HS1_my-house1",
    label: "Can-Do lesson",
    description:
      "Returns a Can-Do checklist of “I can…” statements showing which competencies the learner demonstrated.",
    producesResults: true,
  },
] as const;

// Scenario ids differ between environments: the defaults above are the
// production ids, staging carries `develop/`-prefixed equivalents. Either can be
// overridden per environment from the matching `.env.<mode>` file.
const OVERRIDES = [
  {
    envValue: import.meta.env.VITE_SCENARIO_ID_FREE_CONVERSATION,
    stagingId: "develop/con-school-10min-gemini-1",
  },
  {
    envValue: import.meta.env.VITE_SCENARIO_ID_SPEAKING_TEST,
    stagingId: "develop/speaking-test-1",
  },
  {
    envValue: import.meta.env.VITE_SCENARIO_ID_CAN_DO_LESSON,
    stagingId: "develop/S1_T1_about-me",
  },
] as const;

export const DEMO_SCENARIOS: readonly DemoScenario[] = DEFAULT_SCENARIOS.map(
  (scenario, index) => {
    const override = OVERRIDES[index];
    if (!override) return scenario;
    const id =
      override.envValue?.trim() ||
      (IS_PRODUCTION_PLATFORM ? scenario.id : override.stagingId);
    return id === scenario.id ? scenario : { ...scenario, id };
  },
);

export function findScenario(
  scenarios: readonly DemoScenario[],
  id: string | null,
): DemoScenario | null {
  if (!id) return null;
  return scenarios.find((scenario) => scenario.id === id) ?? null;
}

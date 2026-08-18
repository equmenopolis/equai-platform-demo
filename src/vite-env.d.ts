/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_EQU_AI_PLATFORM_API_KEY?: string;
  readonly VITE_EQU_AI_PLATFORM_URL?: string;
  readonly VITE_LEARNER_WEBAPP_URL?: string;
  readonly VITE_SCENARIO_ID_FREE_CONVERSATION?: string;
  readonly VITE_SCENARIO_ID_SPEAKING_TEST?: string;
  readonly VITE_SCENARIO_ID_CAN_DO_LESSON?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

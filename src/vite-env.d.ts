/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_EQU_AI_PLATFORM_API_KEY?: string;
  readonly VITE_EQU_AI_PLATFORM_URL?: string;
  readonly VITE_LEARNER_WEBAPP_URL?: string;
  readonly VITE_DEFAULT_SCENARIO_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

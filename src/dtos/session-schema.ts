import { z } from "zod";

// Shape of POST /v1/sessions. langx-backend snake_cases every /v1 response
// (routes/v1/index.ts keysToSnakeDeep), which is why these keys are snake_case
// while the rest of the app is camelCase.
export const CreateSessionResponseSchema = z.object({
  session: z.object({
    id: z.string(),
    scenario_id: z.string().nullable(),
    user_id: z.string().nullable(),
    language: z.string().nullable(),
    started_at: z.number().nullable(),
    ended_at: z.number().nullable(),
    created_at: z.number().nullable(),
  }),
  nonce: z.string(),
  conversation_url: z.string(),
  status: z.string(),
});

export type CreateSessionResponse = z.infer<typeof CreateSessionResponseSchema>;

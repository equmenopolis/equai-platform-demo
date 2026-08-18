import { useCallback } from "react";
import { createSession, type CreateSessionInput } from "@/lib/platform";

const useSession = () => {
  const create = useCallback(
    (input: CreateSessionInput) => createSession(input),
    [],
  );

  return { create };
};

export default useSession;

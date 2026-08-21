"use client";

import { useCallback } from "react";
import type {
  CreateSessionRequestSchema,
  CreateSessionResponse,
} from "@/app/_dtos";
import { MAINTENANCE_STATUS } from "@/app/_dtos/api-schema";
import { apiClient } from "@/app/_lib/http/apiClient";

export class MaintenanceError extends Error {}

const useSession = () => {
  const create = useCallback(async (data: CreateSessionRequestSchema) => {
    const response = await apiClient.post<CreateSessionResponse>(
      "/sessions",
      data,
    );
    if (response.status === "OK") {
      return response.result;
    }
    if (response.status === MAINTENANCE_STATUS) {
      throw new MaintenanceError(response.errorMessage);
    }
    throw new Error(response.errorMessage);
  }, []);

  return { create };
};

export default useSession;

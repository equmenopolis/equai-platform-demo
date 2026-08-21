export type ApiResponseOk<T = unknown> = {
  status: "OK";
  result: T;
};

export const MAINTENANCE_STATUS = "SERVICE_UNAVAILABLE";

export type ApiResponseError = {
  status: "ERROR" | typeof MAINTENANCE_STATUS;
  errorMessage: string;
};

export type ApiResponse<T = unknown> = ApiResponseOk<T> | ApiResponseError;

export interface EquApiResponse<T = unknown> {
  status: string;
  result?: T;
  errorMessage?: string;
}

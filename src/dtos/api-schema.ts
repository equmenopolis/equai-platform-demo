/** Envelope every EQU AI Platform `/v1` endpoint wraps its payload in. */
export interface EquApiResponse<T = unknown> {
  status: string;
  result?: T;
  errorMessage?: string;
}

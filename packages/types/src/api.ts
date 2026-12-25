export type FieldErrorMap = Readonly<Record<string, readonly string[]>>;

export interface ApiErrorPayload {
  readonly message?: string;
  readonly code?: string;
  readonly field_errors?: FieldErrorMap;
  readonly request_id?: string;
}

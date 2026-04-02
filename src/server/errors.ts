export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status = 400, code = "APP_ERROR", details?: unknown) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function toAppError(error: unknown) {
  if (error instanceof AppError) return error;

  if (error instanceof Error) {
    return new AppError(error.message, 500, "INTERNAL_ERROR");
  }

  return new AppError("Unknown error", 500, "INTERNAL_ERROR");
}

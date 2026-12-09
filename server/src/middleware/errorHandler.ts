import type { NextFunction, Request, Response } from "express";

const INTERNAL_DISCLOSURE_PATTERN =
  /(?:prisma|sql|select\s+|insert\s+|update\s+|delete\s+|node_modules|[a-zA-Z]:\\|\/app\/|\/src\/|\n\s*at\s+)/i;

export function containsSensitiveErrorDetails(message: string): boolean {
  return INTERNAL_DISCLOSURE_PATTERN.test(message);
}

export function apiNotFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    error: "API endpoint not found",
    code: "NOT_FOUND",
  });
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const errorObj = err as {
    status?: number;
    statusCode?: number;
    type?: string;
    message?: string;
    code?: string;
  } | null;

  if (
    (err instanceof SyntaxError && typeof errorObj === "object" && errorObj !== null && "body" in errorObj) ||
    errorObj?.type === "entity.parse.failed"
  ) {
    res.status(400).json({
      error: "Malformed JSON request payload",
      code: "VALIDATION_ERROR",
    });
    return;
  }

  const rawStatus = errorObj?.statusCode ?? errorObj?.status;
  if (errorObj?.type === "entity.too.large" || rawStatus === 413) {
    res.status(413).json({
      error: "Request payload is too large",
      code: "PAYLOAD_TOO_LARGE",
    });
    return;
  }

  if (typeof rawStatus === "number" && rawStatus >= 400 && rawStatus < 500) {
    const candidateMessage =
      typeof errorObj?.message === "string" && errorObj.message.trim().length > 0
        ? errorObj.message.trim()
        : "Invalid request";
    const safeMessage = containsSensitiveErrorDetails(candidateMessage)
      ? "Invalid request"
      : candidateMessage;
    const safeCode =
      typeof errorObj?.code === "string" && /^[A-Z0-9_]+$/.test(errorObj.code) && !errorObj.code.startsWith("P")
        ? errorObj.code
        : "BAD_REQUEST";

    res.status(rawStatus).json({
      error: safeMessage,
      code: safeCode,
    });
    return;
  }

  if (process.env.NODE_ENV !== "test" && process.env.NODE_ENV !== "production") {
    console.error("Unhandled application error:", err);
  }

  res.status(500).json({
    error: "An unexpected internal server error occurred",
    code: "INTERNAL_SERVER_ERROR",
  });
}

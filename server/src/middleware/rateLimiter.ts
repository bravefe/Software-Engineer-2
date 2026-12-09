import type { NextFunction, Request, RequestHandler, Response } from "express";

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  message?: string;
  code?: string;
  skipSuccessfulRequests?: boolean;
  skip?: (req: Request) => boolean;
  keyGenerator?: (req: Request) => string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimiterMiddleware extends RequestHandler {
  reset: () => void;
}

const activeStores: Set<Map<string, RateLimitEntry>> = new Set();

export function resetAllRateLimiters(): void {
  for (const store of activeStores) {
    store.clear();
  }
}

function defaultKeyGenerator(req: Request): string {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function pruneExpiredEntries(store: Map<string, RateLimitEntry>, now: number): void {
  if (store.size < 256) {
    return;
  }
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiterMiddleware {
  const {
    windowMs,
    max,
    message = "Too many requests. Please try again later.",
    code = "RATE_LIMIT_EXCEEDED",
    skipSuccessfulRequests = false,
    skip,
    keyGenerator = defaultKeyGenerator,
  } = options;

  const store = new Map<string, RateLimitEntry>();
  activeStores.add(store);

  const middleware = ((req: Request, res: Response, next: NextFunction): void => {
    if (skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    pruneExpiredEntries(store, now);

    const key = keyGenerator(req);
    let entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      store.set(key, entry);
    }

    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    if (entry.count >= max) {
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.setHeader("RateLimit-Limit", String(max));
      res.setHeader("RateLimit-Remaining", "0");
      res.setHeader("RateLimit-Reset", String(retryAfterSeconds));
      res.status(429).json({
        error: message,
        code,
      });
      return;
    }

    entry.count += 1;
    const activeEntry = entry;

    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - activeEntry.count)));
    res.setHeader("RateLimit-Reset", String(retryAfterSeconds));

    if (skipSuccessfulRequests) {
      let settled = false;
      const releaseIfSuccessful = () => {
        if (settled) return;
        settled = true;
        if (res.statusCode < 400 && activeEntry.count > 0) {
          activeEntry.count -= 1;
        }
      };
      res.once("finish", releaseIfSuccessful);
      res.once("close", releaseIfSuccessful);
    }

    next();
  }) as RateLimiterMiddleware;

  middleware.reset = () => {
    store.clear();
  };

  return middleware;
}

export const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: "Too many failed login attempts. Please try again later.",
});

export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 1000,
  message: "Too many authentication requests. Please try again later.",
});

export const mutationRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 1000,
  skip: (req) => req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS",
  message: "Too many write requests. Please try again later.",
});

export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 3000,
  skip: (req) => req.path === "/health" || req.path === "/ready",
  message: "Too many requests. Please try again later.",
});

import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { loginRateLimiter } from "../middleware/rateLimiter";
import { prisma } from "../prisma";
import {
  COOKIE_NAME,
  createSessionToken,
  getClearSessionCookieOptions,
  getSessionCookieOptions,
  hashSessionToken,
  SESSION_DURATION_MS,
  verifyPassword,
} from "../utils/auth";

const router = Router();

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post("/login", loginRateLimiter, async (req, res): Promise<void> => {
  const { email, password } = req.body || {};

  if (
    !email ||
    !password ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    res.status(400).json({
      error: "Email and password are required",
      code: "VALIDATION_ERROR",
    });
    return;
  }

  const sanitizedEmail = email.trim().toLowerCase();

  try {
    const user = await prisma.user.findUnique({
      where: { email: sanitizedEmail },
    });

    if (!user || !user.isActive) {
      res.status(401).json({
        error: "Invalid email or password",
        code: "INVALID_CREDENTIALS",
      });
      return;
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({
        error: "Invalid email or password",
        code: "INVALID_CREDENTIALS",
      });
      return;
    }

    const token = createSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await prisma.session.create({
      data: {
        id: hashSessionToken(token),
        userId: user.id,
        expiresAt,
      },
    });

    res.cookie(COOKIE_NAME, token, getSessionCookieOptions());

    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: "Authentication service error",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.post("/logout", async (req, res): Promise<void> => {
  const token = req.cookies?.[COOKIE_NAME];
  res.clearCookie(COOKIE_NAME, getClearSessionCookieOptions());

  try {
    if (typeof token === "string" && token.length > 0) {
      await prisma.session.deleteMany({ where: { id: hashSessionToken(token) } });
    }

    res.status(200).json({
      message: "Logged out successfully",
    });
  } catch {
    res.status(500).json({
      error: "Authentication service error",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
});

router.get("/me", requireAuth, (req, res): void => {
  res.status(200).json({
    user: req.user,
  });
});

export default router;

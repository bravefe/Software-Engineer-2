import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { resolve } from "node:path";
import { apiNotFoundHandler, globalErrorHandler } from "./middleware/errorHandler";
import { apiRateLimiter, authRateLimiter, mutationRateLimiter } from "./middleware/rateLimiter";
import { securityHeaders } from "./middleware/securityHeaders";
import authRouter from "./routes/auth";
import healthRouter from "./routes/health";
import reportsRouter from "./routes/reports";
import requestsRouter from "./routes/requests";
import usersRouter from "./routes/users";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(securityHeaders);
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use("/api", apiRateLimiter);
app.use("/api", mutationRateLimiter);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api", healthRouter);
app.use("/api/auth", authRateLimiter, authRouter);
app.use("/api/requests", requestsRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/users", usersRouter);
app.use("/api", apiNotFoundHandler);

app.use(express.static(resolve(__dirname, "../../client/dist")));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || req.path === "/api") {
    apiNotFoundHandler(req, res);
    return;
  }
  res.sendFile(resolve(__dirname, "../../client/dist/index.html"), (error) => {
    if (error) next();
  });
});

app.use(globalErrorHandler);

export { app };
export default app;

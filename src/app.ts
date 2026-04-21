import express, { Application, Request, Response } from "express";
import cors from "cors";
import router from "./app/routers";
import config from "./app/config/index";
import notFound from "./app/middlewares/notFound";
import globalErrorHandler from "./app/middlewares/globalErrorHandler";
import cookieParser from "cookie-parser";
import passport from "passport";
import "./app/config/passport";
import compression from "compression";
import { rateLimiter } from "./app/middlewares/rateLimiter";
import { requestIdMiddleware } from './app/middlewares/requestId';

const app: Application = express();

// middlewares
app.use(
  cors({
    origin: config.frontend_url,
    credentials: true,
  }),
);

// Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// Gzip compression
app.use(compression());
// Redis Rate limit
app.use(rateLimiter());

// ─── Request Tracing ──────────────────────────────────────────────────
app.use(requestIdMiddleware);

// MAIN ROUTE
app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.send({
    message: "Server Is Running..",
    environment: config.node_env,
    uptime: process.uptime().toFixed(2) + " second",
    timeStamp: new Date().toISOString(),
  });
});

// ─── Health Check ─────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'rise-api',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  });
  
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;

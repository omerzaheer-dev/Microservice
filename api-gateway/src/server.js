import dotenv from "dotenv";
dotenv.config();
import logger from "./utils/logger.js";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import Redis from "ioredis";
import { RedisStore } from "rate-limit-redis";
import proxy from "express-http-proxy";
import express from "express";
import { errorHandler } from "./middleware/error.handler.middleware.js";
import { validateToken } from "./middleware/auth.middleware.js";
import { signPayload } from "./utils/HMAC-sign.payload.js";
const app = express();
const PORT = process.env.PORT || 3000;

const redisClient = new Redis(process.env.REDIS_URL);
app.use(helmet());
app.use(cors());
app.use(express.json());

// // to limit user to hit specific endpoints
const sensativeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 5 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Sensative endpoint rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: "Too many requests",
    });
  },
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});
app.use(sensativeLimiter);
app.use((req, res, next) => {
  logger.info(`Requested: ${req.method} url is ${req.url}`);
  logger.info(`body: ${req.body}`);
  next();
});

const proxyOptions = {
  proxyReqPathResolver: (req) => {
    return req.originalUrl.replace(/^\/v1/, "/api");
  },
  proxyErrorHandler: (err, res, next) => {
    logger.error("Proxy error: %o", err);
    res.status(500).json({
      success: false,
      message: `Internal Server Error ${err.message}`,
    });
  },
};
// Proxy requests to Identity Service
app.use(
  "/v1/auth",
  proxy(process.env.IDENTITY_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers["Content-Type"] = "application/json";
      //   if (srcReq.headers.authorization) {
      //     proxyReqOpts.headers["Authorization"] = srcReq.headers.authorization;
      //   }
      return proxyReqOpts;
    },
    userResDecorator: async (proxyRes, proxyResData, req, res) => {
      logger.info(`Response from Identity Service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
  })
);
app.use(
  "/v1/posts",
  validateToken,
  proxy(process.env.POST_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers["Content-Type"] = "application/json";
      if (srcReq.headers.authorization) {
        proxyReqOpts.headers["Authorization"] = srcReq.headers.authorization;
      }
      // Forward minimal user info
      if (srcReq.user && srcReq.user.id) {
        proxyReqOpts.headers["x-user-id"] = String(srcReq.user.id);
      }

      if (srcReq.user) {
        try {
          const userJson = JSON.stringify(srcReq.user);
          const userB64 = Buffer.from(userJson).toString("base64");
          proxyReqOpts.headers["x-user"] = userB64;

          // optional HMAC signature so Posts service can verify integrity
          const signature = signPayload(userB64);
          if (signature) proxyReqOpts.headers["x-user-signature"] = signature;
        } catch (e) {
          logger.error("Failed to serialize srcReq.user: %o", e);
        }
      }

      return proxyReqOpts;
    },
    userResDecorator: async (proxyRes, proxyResData, req, res) => {
      logger.info(`Response from Identity Service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
  })
);
// app.use("/api/auth/register", sensativeLimiter);
// app.use("/api/auth", authRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`Api Gateway is running on port ${PORT}`);
  logger.info(
    `Identity Service is running on port ${process.env.IDENTITY_SERVICE_URL}`
  );
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at: %o, reason: %o", promise, reason);
});
export default app;

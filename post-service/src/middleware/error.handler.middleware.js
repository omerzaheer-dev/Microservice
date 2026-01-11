import { logger } from "../utils/logger.js";

export function errorHandler(err, req, res, next) {
  logger.error("Error: %o", err);
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  return res.status(statusCode).json({ error: message });
}

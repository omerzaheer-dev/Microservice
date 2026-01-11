// file: postsMiddleware.js
import jwt from "jsonwebtoken";
import crypto from "crypto";
import logger from "./logger";

function verifySignature(payloadB64, signature) {
  const secret = process.env.GATEWAY_SIGN_SECRET;
  if (!secret) return true; // no signature verification configured
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("hex");
  return signature === expected;
}

export function attachUserFromGateway(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (authHeader) {
    const token = authHeader.split(" ")[1];
    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = payload;
        return next();
      } catch (err) {
        logger.warn("Failed to verify JWT in Posts service: %o", err);
        // intentionally fallthrough to try x-user if available
      }
    }
  }

  // 2) Try x-user header (base64 JSON)
  const userB64 = req.headers["x-user"];
  if (userB64) {
    const signature = req.headers["x-user-signature"];
    if (
      process.env.GATEWAY_SIGN_SECRET &&
      !verifySignature(userB64, signature)
    ) {
      logger.warn("Invalid x-user signature");
      return res.status(401).json({ message: "Invalid user signature" });
    }
    try {
      const userJson = Buffer.from(userB64, "base64").toString("utf8");
      req.user = JSON.parse(userJson);
      return next();
    } catch (e) {
      logger.error("Failed to decode x-user header: %o", e);
      return res.status(400).json({ message: "Invalid x-user header" });
    }
  }

  // 3) Last resort: no user available
  return res.status(401).json({ message: "No authenticated user" });
}

// import { attachUserFromGateway } from "./postsMiddleware.js";

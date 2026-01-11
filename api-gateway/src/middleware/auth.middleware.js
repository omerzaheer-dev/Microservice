import jwt from "jsonwebtoken";
import logger from "../utils/logger.js";
const validateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) {
    logger.warn("Invalid token format");
    return res.status(401).json({ message: "Invalid token format" });
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      logger.error("Token verification failed", { error: err });
      return res.status(403).json({ message: "Token is not valid" });
    }
    req.user = user;
    next();
  });
};
export { validateToken };

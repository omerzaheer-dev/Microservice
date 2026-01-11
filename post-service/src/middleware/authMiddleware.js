// import { logger } from "../utils/logger";

const authenticatedRequest = (req, res, next) => {
  // logger.info("Authenticating request");
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      // logger.warn("No user ID found in headers");
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    req.user = { userId };
    next();
  } catch (err) {
    // logger.error("Authentication error: %o", err);
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }
};
export { authenticatedRequest };

import User from "../models/user.model.js";
import { generateTokens } from "../utils/generateToken.js";
import logger from "../utils/logger.js";
import { validateLogin, validateRegisteration } from "../utils/validation.js";
const registerUser = async (req, res) => {
  logger.info("Register User called");
  try {
    const { error } = validateRegisteration(req.body);
    if (error) {
      logger.warn("Validation error: %o", error.details[0].message);
      return res
        .status(400)
        .json({ success: false, message: error.details[0].message });
    }
    const { username, email, password } = req.body;
    let user = await User.findOne({ $or: [{ email }, { username }] });
    if (user) {
      logger.warn(
        "User already exists with email: %s or username: %s",
        email,
        username
      );
      return res
        .status(400)
        .json({ success: false, message: "User already exists" });
    }
    user = new User({ username, email, password });
    await user.save();
    logger.info("User registered successfully with id: %s", user._id);
    const { accessToken, refreshToken } = generateTokens(user);
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      accessToken,
      refreshToken,
    });
  } catch (err) {
    logger.error("Error in registerUser: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
const LoginUser = async (req, res) => {
  logger.info("Login User called");
  try {
    const { error } = validateLogin(req.body);
    if (error) {
      logger.warn("Validation error: %o", error.details[0].message);
      return res
        .status(400)
        .json({ success: false, message: error.details[0].message });
    }
    const { email, password } = req.body;
    let user = await User.findOne({ email });
    if (!user) {
      logger.warn("Invalid User with email: %s ", email);
      return res
        .status(400)
        .json({ success: false, message: "User dosent exists exists" });
    }
    const isMatch = await user.isValidPassword(password);
    if (!isMatch) {
      logger.warn("Invalid password for email: %s ", email);
      return res
        .status(400)
        .json({ success: false, message: "Invalid credentials" });
    }
    const { accessToken, refreshToken } = await generateTokens(user);
    logger.info("User Logedin successfully with id: %s", user._id);
    return res.status(201).json({
      success: true,
      message: "User Logedin successfully",
      accessToken,
      refreshToken,
    });
  } catch (err) {
    logger.error("Error in Login User: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const RefreshTokenUser = async (req, res) => {
  logger.info("Refresh Token User called");
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      logger.warn("Refresh Token not provided");
      return res
        .status(400)
        .json({ success: false, message: "Refresh Token not provided" });
    }
    const storedToken = await RefreshToken.findOne({ token: refreshToken });
    if (!storedToken || storedToken.expiresAt < new Date()) {
      logger.warn("Invalid Refresh Token: %s", refreshToken);
      return res
        .status(400)
        .json({ success: false, message: "Invalid Refresh Token" });
    }
    const user = await User.findById(storedToken.userId).select("-password");
    if (!user) {
      logger.warn("User not found with id: %s", storedToken.userId);
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
      await generateTokens(user);
    await RefreshToken.deleteOne({ _id: storedToken._id });
    return res.status(200).json({
      success: true,
      message: "Tokens generated successfully",
      newAccessToken,
      newRefreshToken,
    });
  } catch (err) {
    logger.error("Error in Refresh Token User: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
const LogoutUser = async (req, res) => {
  logger.info("Logout User called");
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      logger.warn("Refresh Token not provided");
      return res
        .status(400)
        .json({ success: false, message: "Refresh Token not provided" });
    }
    await Refresh.deleteOne({ token: refreshToken });
    logger.info("User logged out successfully");
    return res
      .status(200)
      .json({ success: true, message: "User logged out successfully" });
  } catch (err) {
    logger.error("Error in Logout User: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export { registerUser, LoginUser, RefreshTokenUser, LogoutUser };

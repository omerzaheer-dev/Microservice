import express from "express";
import {
  registerUser,
  LoginUser,
  RefreshTokenUser,
  LogoutUser,
} from "../controllers/user.controller.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", LoginUser);
router.post("/refresh-token", RefreshTokenUser);
router.post("/logout", LogoutUser);

export default router;

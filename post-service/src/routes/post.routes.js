import express from "express";
import {
  createPosts,
  fetchAllPosts,
  getPost,
} from "../controllers/post.controller.js";
import { authenticatedRequest } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticatedRequest);
router.post("/create-post", createPosts);
router.get("/all-posts", fetchAllPosts);

// router.post("/register", registerUser);
// router.post("/login", LoginUser);
// router.post("/login", RefreshTokenUser);
// router.post("/login", LogoutUser);

export default router;

import Post from "../models/post.model.js";
import { logger } from "../utils/logger.js";
const createPosts = async (req, res) => {
  logger.info("create Posts called");
  try {
    const { content } = req.body;
    const newlyCreatedPost = new Post({
      content,
      user: req.user.userId,
    });
    await newlyCreatedPost.save();
    logger.info("Post created with id: %s", newlyCreatedPost._id);
    return res
      .status(201)
      .json({ success: true, message: "Post created successfully" });
  } catch (err) {
    logger.error("Error creating posts: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
const fetchAllPosts = async (req, res) => {
  logger.info("fetch all posts called");
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const cacheKey = `posts:${page}:${limit}`;
    const cachedPosts = req.redisClient.get(cacheKey);
    if (cachedPosts) {
      logger.info("Serving posts from cache for key: %s", cacheKey);
      return res
        .status(200)
        .json({ success: true, posts: JSON.parse(cachedPosts) });
    }
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "username email");
    req.redisClient.setex(cacheKey, 60, JSON.stringify(posts));
    logger.info("Fetched posts from DB and cached with key: %s", cacheKey);
    return res.status(200).json({ success: true, posts });
  } catch (err) {
    logger.error("Error fetching posts: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
const getPost = async (req, res) => {
  logger.info("get post called");
  try {
    return res
      .status(400)
      .json({ success: false, message: "User already exists" });
  } catch (err) {
    logger.error("Error fetching post by id: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
const deletePost = async (req, res) => {
  logger.info("del post called");
  try {
    return res
      .status(400)
      .json({ success: false, message: "User already exists" });
  } catch (err) {
    logger.error("Error fetching posts: %o", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export { createPosts, fetchAllPosts, getPost, deletePost };


const express = require("express");
const router = express.Router();

const posts = require("../data/posts");

// GET /posts
// Retrieve all posts
router.get("/", (req, res) => {
  res.status(200).json(posts);
});

// GET /posts/:id
// Retrieve one post by ID
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      message: "Invalid post ID"
    });
  }

  const post = posts.find(post => post.id === id);

  if (!post) {
    return res.status(404).json({
      message: "Post not found"
    });
  }

  res.status(200).json(post);
});

// POST /posts
// Create a new post
router.post("/", (req, res) => {
  const { title, content } = req.body;

  if (
    typeof title !== "string" ||
    typeof content !== "string" ||
    !title.trim() ||
    !content.trim()
  ) {
    return res.status(400).json({
      message: "Title and content are required"
    });
  }

  const newPost = {
    id: posts.length > 0
      ? Math.max(...posts.map(post => post.id)) + 1
      : 1,
    title: title.trim(),
    content: content.trim(),
    timestamp: new Date().toISOString()
  };

  posts.push(newPost);

  res.status(201).json({
    message: "Post created successfully",
    post: newPost
  });
});

// PUT /posts/:id
// Update a post
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const { title, content } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      message: "Invalid post ID"
    });
  }

  const post = posts.find(post => post.id === id);

  if (!post) {
    return res.status(404).json({
      message: "Post not found"
    });
  }

  if (
    typeof title !== "string" ||
    typeof content !== "string" ||
    !title.trim() ||
    !content.trim()
  ) {
    return res.status(400).json({
      message: "Title and content are required"
    });
  }

  post.title = title.trim();
  post.content = content.trim();
  post.timestamp = new Date().toISOString();

  res.status(200).json({
    message: "Post updated successfully",
    post: post
  });
});

// DELETE /posts/:id
// Delete a post
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      message: "Invalid post ID"
    });
  }

  const index = posts.findIndex(post => post.id === id);

  if (index === -1) {
    return res.status(404).json({
      message: "Post not found"
    });
  }

  const deletedPost = posts.splice(index, 1)[0];

  res.status(200).json({
    message: "Post deleted successfully",
    post: deletedPost
  });
});

module.exports = router;

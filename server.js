const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const SECRET = process.env.JWT_SECRET;
require("dotenv").config();

//import models
const Comment = require("./models/comments");
const News = require("./models/news");
const User = require("./models/user");
const Post = require("./models/post");

const app = express();

// middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// admin middleware
function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admins only" });
  }
  next();
}

// connect to MongoDB
mongoose
  mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));


// test route
app.get("/", (req, res) => {
  res.send("API running");
});

// post news
app.post("/news", auth, adminOnly, async (req, res) => {
  try {
    const news = new News({
      title: req.body.title,
      text: req.body.text
    });
    await axios.post(
      "http://localhost:3000/news",
      { title, text },
      { headers: { Authorization: token } }
    );

    await news.save();
    res.json(news);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get news
app.get("/news", async (req, res) => {
  const news = await News.find().sort({ createdAt: -1 });
  res.json(news);
});

// register
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      username,
      password: hashedPassword
    });

    await user.save();

    res.json({ message: "User created" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// login
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(400).json({ message: "Wrong password" });
    }

    const token = jwt.sign(
      {
        username: user.username,
        role: user.role
      },
      SECRET
    );

    res.json({ token });

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).json({ message: "No token" });
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

// create post
app.post("/posts", auth, async (req, res) => {
  try {
    const post = new Post({
      text: req.body.text,
      username: req.user.username
    });

    await post.save();

    res.json(post);

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// get all posts
app.get("/posts", async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 });
  res.json(posts);
});

// delete post
app.delete("/posts/:id", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    // allow if admin OR owner
    if (
      post.username !== req.user.username &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    await Post.findByIdAndDelete(req.params.id);

    res.json({
      message: "Post deleted"
    });

  } catch (err) {
    res.status(500).json({
      message: "Server error"
    });
  }
});

// create comment
app.post("/comments", auth, async (req, res) => {
  try {
    const comment = new Comment({
      postId: req.body.postId,
      username: req.user.username,
      text: req.body.text
    });

    await comment.save();

    res.json(comment);

  } catch (err) {
    res.status(500).json({
      message: "Error creating comment"
    });
  }
});

// get comments for post
app.get("/comments/:postId", async (req, res) => {
  try {
    const comments = await Comment.find({
      postId: req.params.postId
    }).sort({ createdAt: 1 });

    res.json(comments);

  } catch (err) {
    res.status(500).json({
      message: "Error loading comments"
    });
  }
});

// start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
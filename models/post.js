const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    text: String,
    username: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Post", postSchema);
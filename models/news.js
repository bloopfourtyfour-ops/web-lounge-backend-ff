const mongoose = require("mongoose");

const newsSchema = new mongoose.Schema(
  {
    text: String,
    title: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("News", newsSchema);
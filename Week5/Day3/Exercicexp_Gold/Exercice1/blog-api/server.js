
const express = require("express");

const app = express();

app.get("/", (req, res) => {
    res.send("MY BLOG API SERVER IS WORKING!");
});

app.get("/posts", (req, res) => {
    res.json([
        {
            id: 1,
            title: "My first post",
            content: "Hello Express!"
        }
    ]);
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});

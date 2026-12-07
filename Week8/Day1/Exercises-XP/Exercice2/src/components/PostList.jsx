import React from "react";
import posts from "../data/posts.json";

function PostList() {
  return (
    <div className="post-list">
      {posts.map((post) => (
        <div className="post-card" key={post.id}>
          <h2>{post.title}</h2>
          <p>{post.content}</p>
        </div>
      ))}
    </div>
  );
}

export default PostList;

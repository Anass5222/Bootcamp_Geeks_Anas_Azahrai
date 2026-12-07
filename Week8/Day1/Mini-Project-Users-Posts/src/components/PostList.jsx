import React, { Component } from 'react';

class PostList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      posts: [],
      errorMsg: ''
    };
  }

  componentDidMount() {
    fetch('https://jsonplaceholder.typicode.com/posts')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then((data) => {
        this.setState({ posts: data });
      })
      .catch(() => {
        this.setState({ errorMsg: 'Error retrieving data' });
      });
  }

  render() {
    const { posts, errorMsg } = this.state;

    return (
      <div style={{ textAlign: 'center' }}>
        <h2>List of posts:</h2>
        {posts.length
          ? posts.map((post) => (
              <div key={post.id} style={{ marginBottom: '20px' }}>
                <div><strong>ID:</strong> {post.id}</div>
                <div><strong>Title:</strong> {post.title}</div>
                <div><strong>Body:</strong> {post.body}</div>
              </div>
            ))
          : null}
        {errorMsg ? <div>{errorMsg}</div> : null}
      </div>
    );
  }
}

export default PostList;
import React, { Component } from 'react';
import PostList from './components/PostList';
import UsersList from './components/UsersList';

class App extends Component {
  render() {
    return (
      <div className="App">
        <UsersList />
        <PostList />
      </div>
    );
  }
}

export default App;
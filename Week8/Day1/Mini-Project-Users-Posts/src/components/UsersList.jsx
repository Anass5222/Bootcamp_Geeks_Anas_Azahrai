import React, { Component } from 'react';

class UsersList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      items: [],
      isLoaded: false
    };
  }

  componentDidMount() {
    fetch('https://jsonplaceholder.typicode.com/users')
      .then((res) => res.json())
      .then((json) => {
        this.setState({
          items: json,
          isLoaded: true
        });
      });
  }

  render() {
    const { isLoaded, items } = this.state;

    if (!isLoaded) {
      return <div>Loading...</div>;
    }

    return (
      <div style={{ textAlign: 'center' }}>
        <h2>List of users:</h2>
        {items.map((user) => (
          <div key={user.id} style={{ marginBottom: '20px' }}>
            <div><strong>ID:</strong> {user.id}</div>
            <div><strong>Name:</strong> {user.name}</div>
            <div><strong>Username:</strong> {user.username}</div>
            <div><strong>Email:</strong> {user.email}</div>
            <div><strong>City:</strong> {user.address.city}</div>
          </div>
        ))}
      </div>
    );
  }
}

export default UsersList;
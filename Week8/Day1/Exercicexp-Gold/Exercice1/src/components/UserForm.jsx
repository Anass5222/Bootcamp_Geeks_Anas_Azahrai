import React, { Component } from 'react';

class UserForm extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: '',
      email: '',
    };
  }

  handleUserChange = (event) => {
    this.setState({ user: event.target.value });
  };

  handleEmailChange = (event) => {
    this.setState({ email: event.target.value });
  };

  handleSubmit = (event) => {
    event.preventDefault();
    const { user, email } = this.state;

    console.log(`User name : ${user}`);
    console.log(`User Email : ${email}`);

    fetch('https://jsonplaceholder.typicode.com/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ name: user, email: email }),
    })
      .then((res) => res.json())
      .then((data) => console.log(data))
      .catch((err) => console.error(err));
  };

  render() {
    return (
      <form onSubmit={this.handleSubmit}>
        <input
          type="text"
          name="user"
          value={this.state.user}
          onChange={this.handleUserChange}
        />
        <input
          type="email"
          name="email"
          value={this.state.email}
          onChange={this.handleEmailChange}
        />
        <br />
        <button type="submit">Add user</button>
      </form>
    );
  }
}

export default UserForm;
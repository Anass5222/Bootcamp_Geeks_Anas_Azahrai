import React, { Component } from "react";
import "./App.css";

// Child Component
class Child extends Component {

  componentWillUnmount() {
    alert("The Child component is unmounted!");
  }

  render() {
    return (
      <h2>Hello World!</h2>
    );
  }
}

// Parent Component
class App extends Component {

  constructor(props) {
    super(props);

    this.state = {
      show: true
    };
  }

  handleDelete = () => {
    this.setState({
      show: false
    });
  };

  render() {
    return (
      <div className="App">
        <h1>React Lifecycle - Unmounting</h1>

        {this.state.show && <Child />}

        <button onClick={this.handleDelete}>
          Delete
        </button>

      </div>
    );
  }
}

export default App;
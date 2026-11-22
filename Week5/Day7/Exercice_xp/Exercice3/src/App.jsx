
import React, { Component } from "react";
import "./App.css";

// Child Component
class Child extends Component {

  componentWillUnmount() {
    alert("The Child component is unmounted!");
  }

  render() {
    return <h1>Hello World!</h1>;
  }
}

// App Component
class App extends Component {

  constructor(props) {
    super(props);

    this.state = {
      show: true
    };
  }

  deleteChild = () => {
    this.setState({
      show: false
    });
  };

  render() {
    return (
      <div className="container">

        <h1>Lifecycle Unmounting</h1>

        {this.state.show && <Child />}

        <button onClick={this.deleteChild}>
          Delete
        </button>

      </div>
    );
  }
}

export default App;

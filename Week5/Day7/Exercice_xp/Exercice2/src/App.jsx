
import React, { Component } from "react";
import "./App.css";

class App extends Component {
  constructor(props) {
    super(props);

    this.state = {
      favoriteColor: "red"
    };
  }

  // PART I: shouldComponentUpdate
  shouldComponentUpdate(nextProps, nextState) {
    return true;
    // Si tu retournes false, React ne fera pas le rendu.
  }

  // PART II: componentDidMount
  componentDidMount() {
    setTimeout(() => {
      this.setState({
        favoriteColor: "yellow"
      });
    }, 1000);
  }

  // PART II: componentDidUpdate
  componentDidUpdate() {
    console.log("after update");
  }

  // PART III: getSnapshotBeforeUpdate
  getSnapshotBeforeUpdate(prevProps, prevState) {
    console.log("in getSnapshotBeforeUpdate");

    return null;
  }

  // Render
  render() {
    return (
      <div className="container">
        <h1>My Favorite Color</h1>

        <h2 style={{ color: this.state.favoriteColor }}>
          My favorite color is {this.state.favoriteColor}
        </h2>

        <button
          onClick={() =>
            this.setState({ favoriteColor: "blue" })
          }
        >
          Change Color
        </button>
      </div>
    );
  }
}

export default App;

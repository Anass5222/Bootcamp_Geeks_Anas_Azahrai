import React, { Component } from "react";

class Color extends Component {
  constructor(props) {
    super(props);

    this.state = {
      favoriteColor: "red"
    };
  }

  componentDidMount() {
    setTimeout(() => {
      this.setState({ favoriteColor: "yellow" });
    }, 2000);
  }

  getSnapshotBeforeUpdate(prevProps, prevState) {
    console.log("in getSnapshotBeforeUpdate");

    return null;
  }

  componentDidUpdate() {
    console.log("after update");
  }

  render() {
    return (
      <div>
        <h1>My favorite color is {this.state.favoriteColor}</h1>
      </div>
    );
  }
}

export default Color;
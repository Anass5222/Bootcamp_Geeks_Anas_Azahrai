
import React, { Component } from "react";
import ErrorBoundary from "./ErrorBoundary";
import "./App.css";

class App extends Component {
  constructor(props) {
    super(props);
    this.errorRef = React.createRef();
  }

  render() {
    return (
      <div className="app">
        <button onClick={() => this.errorRef.current.occurError()}>
          Occur an error
        </button>

        <ErrorBoundary ref={this.errorRef} />
      </div>
    );
  }
}

export default App;

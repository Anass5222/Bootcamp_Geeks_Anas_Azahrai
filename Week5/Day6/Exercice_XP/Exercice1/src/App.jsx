
import React, { Component } from "react";
import ErrorBoundary from "./ErrorBoundary";
import "./App.css";

// BuggyCounter Component
class BuggyCounter extends Component {
  constructor(props) {
    super(props);

    this.state = {
      counter: 0,
    };
  }

  handleClick = () => {
    this.setState({
      counter: this.state.counter + 1,
    });
  };

  render() {
    if (this.state.counter >= 5) {
      throw new Error("I crashed!");
    }

    return (
      <div className="counter" onClick={this.handleClick}>
        <h3>
          {this.props.name}: {this.state.counter}
        </h3>
        <p>Click on the counter to increase it</p>
      </div>
    );
  }
}

function App() {
  return (
    <div className="app">
      <h1>React Error Boundary</h1>

      {/* Simulation 1 */}
      <section>
        <h2>Simulation 1: One Error Boundary for Two Counters</h2>

        <ErrorBoundary>
          <BuggyCounter name="Counter 1" />
          <BuggyCounter name="Counter 2" />
        </ErrorBoundary>
      </section>

      {/* Simulation 2 */}
      <section>
        <h2>Simulation 2: Separate Error Boundaries</h2>

        <ErrorBoundary>
          <BuggyCounter name="Counter 3" />
        </ErrorBoundary>

        <ErrorBoundary>
          <BuggyCounter name="Counter 4" />
        </ErrorBoundary>
      </section>

      {/* Simulation 3 */}
      <section>
        <h2>Simulation 3: Without Error Boundary</h2>

        <BuggyCounter name="Counter 5" />
      </section>
    </div>
  );
}

export default App;

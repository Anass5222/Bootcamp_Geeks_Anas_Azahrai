
import React, { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      error: null,
      errorInfo: null,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.log("Error caught:", error);

    this.setState({
      error: error,
      errorInfo: errorInfo,
    });
  }

  render() {
    if (this.state.error) {
      return (
        <div className="error-container">
          <h2>Something went wrong.</h2>

          <details style={{ whiteSpace: "pre-wrap" }}>
            {this.state.error.toString()}
            <br />
            {this.state.errorInfo &&
              this.state.errorInfo.componentStack}
          </details>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;


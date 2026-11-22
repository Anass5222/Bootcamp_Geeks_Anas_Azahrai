
import React, { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error: error
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error caught:", error);

    this.setState({
      errorInfo: errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card my-4">
          <div className="card-header">
            An error has occurred in this component.
            <a href="/" className="ms-2">
              Reload this page
            </a>
          </div>

          <div className="card-body">
            <details open>
              <summary>Click for error details</summary>

              <p className="mt-2">
                {this.state.error?.toString()}
              </p>

              <pre className="error-stack">
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

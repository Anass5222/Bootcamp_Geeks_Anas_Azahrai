
import React, { Component } from "react";
import Modal from "./Modal";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      errorInfo: errorInfo.componentStack
    });
  }

  occurError = () => {
    this.setState({
      hasError: true,
      errorInfo: "in r\nin div\nin r\nin StrictMode"
    });
  };

  closeModal = () => {
    this.setState({
      hasError: false,
      errorInfo: null
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <Modal
          errorInfo={this.state.errorInfo}
          onClose={this.closeModal}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

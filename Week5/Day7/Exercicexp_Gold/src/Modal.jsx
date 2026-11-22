
import React, { Component } from "react";
import "./Modal.css";

class Modal extends Component {
  render() {
    return (
      <div className="modal-background">
        <div className="modal-body">
          <div>Error: Something went wrong!</div>

          <details open>
            <summary>Details</summary>

            <pre>{this.props.errorInfo}</pre>
          </details>

          <p>Please try it again</p>

          <button onClick={this.props.onClose}>
            Close
          </button>
        </div>
      </div>
    );
  }
}

export default Modal;

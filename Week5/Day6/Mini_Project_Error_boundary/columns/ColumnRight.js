
import React, { useState } from "react";
import ErrorBoundary from "../ErrorBoundary";

function ColumnRight() {
  const [text, setText] = useState(
    JSON.stringify({
      function: "I live to crash"
    })
  );

  const replaceString = () => {
    setText({
      function: "I live to crash"
    });
  };

  const invokeEventHandler = () => {
    throw new Error("This is an event handler error!");
  };

  return (
    <div className="right-column">
      <h2>Right column</h2>

      <p>
        There are two types of errors we can trigger inside
        this component: A rendering error and a regular
        javascript error.
      </p>

      <hr />

      <p>
        Clicking this button will replace the{" "}
        <code>stringified</code> object,{" "}
        <code>
          {'{"function":"I live to crash"}'}
        </code>
        , with the original object. This will result in a
        rendering error.
      </p>

      <ErrorBoundary>
        <p>
          {text}
        </p>
      </ErrorBoundary>

      <button
        className="btn btn-danger"
        onClick={replaceString}
      >
        Replace string with object
      </button>

      <hr />

      <p>
        Clicking this button will invoke an event handler,
        inside of which an error is thrown.
      </p>

      <button
        className="btn btn-danger"
        onClick={invokeEventHandler}
      >
        Invoke event handler
      </button>
    </div>
  );
}

export default ColumnRight;

import React, { useState } from "react";
import ErrorBoundary from "../ErrorBoundary.jsx";

function ColumnRight() {
  const [text, setText] = useState(
    JSON.stringify({ function: "I live to crash" })
  );

  const replaceString = () => {
    setText({ function: "I live to crash" });
  };

  const invokeEventHandler = () => {
    throw new Error("This is an event handler error!");
  };

  return (
    <div className="right-column">
      <h2>Right column</h2>

      <p>
        There are two types of errors we can trigger inside this
        component: a rendering error and a regular JavaScript error.
      </p>

      <hr />

      <p>
        Clicking this button will replace the stringified object
        with the original JavaScript object.
      </p>

      <ErrorBoundary>
        <p>{text}</p>
      </ErrorBoundary>

      <button className="btn btn-danger" onClick={replaceString}>
        Replace string with object
      </button>

      <hr />

      <p>
        Clicking this button will invoke an event handler inside
        which an error is thrown.
      </p>

      <button className="btn btn-danger" onClick={invokeEventHandler}>
        Invoke event handler
      </button>
    </div>
  );
}

export default ColumnRight;

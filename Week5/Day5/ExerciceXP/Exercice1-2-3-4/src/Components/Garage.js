import React from "react";

function Garage(props) {
  return React.createElement(
    "h3",
    null,
    `Who lives in my ${props.size} Garage?`
  );
}

export default Garage;
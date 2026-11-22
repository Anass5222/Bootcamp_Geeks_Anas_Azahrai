import React, { useState } from "react";

function Phone() {
  const [brand] = useState("Samsung");
  const [model] = useState("Galaxy S20");
  const [color, setColor] = useState("black");
  const [year] = useState(2020);

  const changeColor = () => {
    setColor("blue");
  };

  return React.createElement(
    "div",
    null,

    React.createElement("h3", null, "Phone Information"),

    React.createElement("p", null, `Brand: ${brand}`),

    React.createElement("p", null, `Model: ${model}`),

    React.createElement("p", null, `Color: ${color}`),

    React.createElement("p", null, `Year: ${year}`),

    React.createElement(
      "button",
      { onClick: changeColor },
      "Change Phone Color"
    )
  );
}

export default Phone;
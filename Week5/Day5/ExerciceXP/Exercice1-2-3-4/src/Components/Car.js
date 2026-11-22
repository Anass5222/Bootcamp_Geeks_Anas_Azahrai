import React, { useState } from "react";
import Garage from "./Garage.js";

function Car({ carInfo }) {
  const [color, setColor] = useState("red");

  return React.createElement(
    "div",
    null,

    React.createElement(
      "h3",
      null,
      `This car is ${color} ${carInfo.model}`
    ),

    React.createElement(
      "button",
      {
        onClick: () => setColor("blue")
      },
      "Change color"
    ),

    React.createElement(Garage, {
      size: "small"
    })
  );
}

export default Car;
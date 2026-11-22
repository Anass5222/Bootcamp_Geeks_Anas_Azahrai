import React from "react";

import Car from "./Components/Car.js";
import Events from "./Components/Events.js";
import Phone from "./Components/Phone.js";
import Color from "./Components/Color.js";

// Exercise 1
const carinfo = {
  name: "Ford",
  model: "Mustang"
};

function App() {
  return React.createElement(
    "div",
    null,

    React.createElement(
      "h1",
      null,
      "React Exercises XP"
    ),

    React.createElement(
      "section",
      null,
      React.createElement("h2", null, "Exercise 1: Car"),
      React.createElement(Car, { carInfo: carinfo })
    ),

    React.createElement(
      "hr"
    ),

    React.createElement(
      "section",
      null,
      React.createElement("h2", null, "Exercise 2: Events"),
      React.createElement(Events)
    ),

    React.createElement(
      "hr"
    ),

    React.createElement(
      "section",
      null,
      React.createElement("h2", null, "Exercise 3: Phone"),
      React.createElement(Phone)
    ),

    React.createElement(
      "hr"
    ),

    React.createElement(
      "section",
      null,
      React.createElement("h2", null, "Exercise 4: useEffect"),
      React.createElement(Color)
    )
  );
}

export default App;
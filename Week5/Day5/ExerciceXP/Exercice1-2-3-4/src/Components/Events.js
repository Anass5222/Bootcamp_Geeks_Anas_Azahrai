import React, { useState } from "react";

function Events() {

  // Part I: Click event
  const clickMe = () => {
    alert("I was clicked");
  };

  // Part II: Enter key event
  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      alert(
        `The Enter key was pressed, your input is: ${event.target.value}`
      );
    }
  };

  // Part III: Toggle ON/OFF
  const [isToggleOn, setIsToggleOn] = useState(true);

  const toggleButton = () => {
    setIsToggleOn((previousValue) => !previousValue);
  };

  return React.createElement(
    "div",
    null,

    React.createElement("h3", null, "Part I:"),

    React.createElement(
      "button",
      { onClick: clickMe },
      "Click Me"
    ),

    React.createElement("h3", null, "Part II:"),

    React.createElement("input", {
      type: "text",
      placeholder: "Press the ENTER key!",
      onKeyDown: handleKeyDown
    }),

    React.createElement("h3", null, "Exercise 9:"),

    React.createElement(
      "button",
      { onClick: toggleButton },
      isToggleOn ? "ON" : "OFF"
    )
  );
}

export default Events;
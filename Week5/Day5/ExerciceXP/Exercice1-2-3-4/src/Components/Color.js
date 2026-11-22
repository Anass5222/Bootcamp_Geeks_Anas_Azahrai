import React, { useState, useEffect, useRef } from "react";

function Color() {
  const [favoriteColor, setFavoriteColor] = useState("red");

  const alertShown = useRef(false);

  useEffect(() => {
    if (!alertShown.current) {
      alertShown.current = true;
      alert("useEffect reached");
    }

    setFavoriteColor("yellow");
  }, []);

  const changeColor = () => {
    setFavoriteColor("blue");
  };

  return React.createElement(
    "div",
    null,

    React.createElement(
      "h1",
      null,
      "My Favorite Color is ",
      React.createElement("i", null, favoriteColor)
    ),

    React.createElement(
      "button",
      { onClick: changeColor },
      "Change Color"
    )
  );
}

export default Color;
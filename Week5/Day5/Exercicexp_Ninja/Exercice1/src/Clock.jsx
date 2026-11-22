
import React, { useState, useEffect } from "react";

function Clock() {
  const [currentDate, setCurrentDate] = useState(new Date());

  function tick() {
    setCurrentDate(new Date());
  }

  useEffect(() => {
    const timer = setInterval(tick, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="clock">
      <h1>Hello World</h1>

      <h2>It is time: {currentDate.toLocaleTimeString()}</h2>
    </div>
  );
}

export default Clock;

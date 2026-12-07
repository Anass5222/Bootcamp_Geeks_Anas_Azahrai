
import React, { useState, useEffect } from "react";
import "./Calculator.css";

function Calculator() {
  const [number1, setNumber1] = useState("");
  const [number2, setNumber2] = useState("");
  const [operation, setOperation] = useState("addition");
  const [result, setResult] = useState(null);
  const [displayedResult, setDisplayedResult] = useState(0);
  const [error, setError] = useState("");

  // Counter countdown effect
  useEffect(() => {
    if (result === null) {
      setDisplayedResult(0);
      return;
    }

    let current = result;
    setDisplayedResult(current);

    const interval = setInterval(() => {
      if (current > 0) {
        current = Math.max(0, current - 1);
      } else if (current < 0) {
        current = Math.min(0, current + 1);
      }

      setDisplayedResult(current);

      if (current === 0) {
        clearInterval(interval);
      }
    }, 150);

    return () => clearInterval(interval);
  }, [result]);

  // Calculate operation
  function handleCalculate(event) {
    event.preventDefault();
    setError("");

    if (number1.trim() === "" || number2.trim() === "") {
      setError("Please enter both numbers.");
      setResult(null);
      return;
    }

    const num1 = Number(number1);
    const num2 = Number(number2);

    let calculation;

    switch (operation) {
      case "addition":
        calculation = num1 + num2;
        break;

      case "subtraction":
        calculation = num1 - num2;
        break;

      case "multiplication":
        calculation = num1 * num2;
        break;

      case "division":
        if (num2 === 0) {
          setError("Division by zero is not allowed.");
          setResult(null);
          return;
        }
        calculation = num1 / num2;
        break;

      default:
        calculation = num1 + num2;
    }

    setResult(calculation);
  }

  return (
    <div className="calculator">
      <h1>React Calculator</h1>

      <form onSubmit={handleCalculate}>
        <div className="inputs-container">
          <input
            type="number"
            step="any"
            placeholder="First number"
            value={number1}
            onChange={(e) => setNumber1(e.target.value)}
          />

          <input
            type="number"
            step="any"
            placeholder="Second number"
            value={number2}
            onChange={(e) => setNumber2(e.target.value)}
          />
        </div>

        <select
          value={operation}
          onChange={(e) => setOperation(e.target.value)}
        >
          <option value="addition">Addition (+)</option>
          <option value="subtraction">Subtraction (-)</option>
          <option value="multiplication">Multiplication (×)</option>
          <option value="division">Division (÷)</option>
        </select>

        <button type="submit">
          Calculate!
        </button>
      </form>

      {error && <p className="error-message">{error}</p>}

      <div className="result-container">
        <span className="result-label">COUNTDOWN RESULT</span>

        <div className="result">
          {displayedResult.toLocaleString("en-US", {
            maximumFractionDigits: 10
          })}
        </div>
      </div>
    </div>
  );
}

export default Calculator;

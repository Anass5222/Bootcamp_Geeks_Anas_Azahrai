
import React, { useState } from "react";

function Forms() {

  // Part I
  const [username, setUsername] = useState("");

  // Part IV
  const [age, setAge] = useState("");

  // Part V
  const [errormessage, setErrormessage] = useState("");

  // Part VI
  const [message, setMessage] = useState(
    "The content of a textarea goes in the value attribute"
  );

  // Part VII
  const [car, setCar] = useState("Volvo");

  // Part III: Submit Handler
  function mySubmitHandler(event) {
    event.preventDefault();

    alert(`You are submitting ${username}`);
  }

  // Part V: Age Validation
  function handleAgeChange(event) {
    const value = event.target.value;

    setAge(value);

    if (value !== "" && isNaN(value)) {
      alert("You must enter a number!");
      setErrormessage("Your age must be a number");
    } else {
      setErrormessage("");
    }
  }

  // Part II: Conditional Rendering
  let header = null;

  if (username !== "") {
    header = (
      <h1>Hello {username} {age}</h1>
    );
  }

  return (
    <div className="container">

      {header}

      <form onSubmit={mySubmitHandler}>

        <label>Enter your name:</label>

        <input
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Enter your name"
        />

        <label>Enter your age:</label>

        <input
          type="text"
          value={age}
          onChange={handleAgeChange}
          placeholder="Enter your age"
        />

        {/* Error Message */}
        <p style={{ color: "red" }}>
          {errormessage}
        </p>

        <button type="submit">
          Submit
        </button>

      </form>

      {/* Part VI: Textarea */}
      <div className="section">

        <label>Textarea example:</label>

        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows="4"
        />

      </div>

      {/* Part VII: Select */}
      <div className="section">

        <label>Choose a car:</label>

        <select
          value={car}
          onChange={(event) => setCar(event.target.value)}
        >
          <option value="Ford">Ford</option>
          <option value="Volvo">Volvo</option>
          <option value="Fiat">Fiat</option>
        </select>

        <p>Selected car: {car}</p>

      </div>

    </div>
  );
}

export default Forms;


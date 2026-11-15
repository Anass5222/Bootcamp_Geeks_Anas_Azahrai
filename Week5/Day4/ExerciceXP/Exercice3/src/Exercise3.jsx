
import React from "react";
import "./Exercise.css";

// Inline styling
const styleHeader = {
  color: "white",
  backgroundColor: "DodgerBlue",
  padding: "10px",
  fontFamily: "Arial",
};

function Exercise() {
  // Array for the list
  const languages = ["HTML", "CSS", "JavaScript", "React"];

  return (
    <div>
      {/* Heading with inline styling */}
      <h1 style={styleHeader}>Welcome to React!</h1>

      {/* Paragraph with CSS class */}
      <p className="para">
        React is a JavaScript library used to build user interfaces.
      </p>

      {/* Link */}
      <a href="https://react.dev/" target="_blank" rel="noreferrer">
        Learn React
      </a>

      {/* Form */}
      <form onSubmit={(event) => {
        event.preventDefault();
        alert("Form submitted!");
      }}>
        <h2>Contact Form</h2>

        <label htmlFor="name">Your name:</label>
        <input
          type="text"
          id="name"
          placeholder="Enter your name"
        />

        <button type="submit">Submit</button>
      </form>

      {/* Image */}
      <img
        src="https://placehold.co/300x150"
        alt="React placeholder"
        width="300"
      />

      {/* List generated using map() */}
      <h2>Programming Languages</h2>

      <ul>
        {languages.map((language, index) => (
          <li key={index}>{language}</li>
        ))}
      </ul>
    </div>
  );
}

export default Exercise;

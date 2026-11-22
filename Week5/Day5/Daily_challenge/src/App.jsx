
import React, { useState } from "react";
import "./App.css";

function App() {
  const [languages, setLanguages] = useState([
    { name: "Php", votes: 0 },
    { name: "Python", votes: 0 },
    { name: "JavaScript", votes: 0 },
    { name: "Java", votes: 0 },
  ]);

  function vote(index) {
    const updatedLanguages = [...languages];

    updatedLanguages[index].votes += 1;

    setLanguages(updatedLanguages);
  }

  return (
    <div className="container">
      <h1>Vote Your Language!</h1>

      {languages.map((language, index) => (
        <div className="language-card" key={language.name}>
          <h2>{language.votes}</h2>

          <span>{language.name}</span>

          <button onClick={() => vote(index)}>
            Click Here
          </button>
        </div>
      ))}
    </div>
  );
}

export default App;

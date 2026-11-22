
import React, { useState } from "react";
import "./App.css";

function App() {
  const [book, setBook] = useState({
    Title: "",
    Author: "",
    Genre: "",
    YearReleased: "",
  });

  const [success, setSuccess] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;

    setBook((previousBook) => ({
      ...previousBook,
      [name]: value,
    }));

    setSuccess(false);
  }

  function handleSubmit(e) {
    e.preventDefault();

    console.log(book);

    setSuccess(true);
  }

  return (
    <div>
      <h1>New Book</h1>

      {success && <p>data sent!</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="title">Title</label>
          <input
            type="text"
            id="title"
            name="Title"
            value={book.Title}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="author">Author</label>
          <input
            type="text"
            id="author"
            name="Author"
            value={book.Author}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="genre">Genre</label>
          <input
            type="text"
            id="genre"
            name="Genre"
            value={book.Genre}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="year">Year Published</label>
          <input
            type="text"
            id="year"
            name="YearReleased"
            value={book.YearReleased}
            onChange={handleChange}
          />
        </div>

        <button type="submit">Submit</button>
      </form>
    </div>
  );
}

export default App;

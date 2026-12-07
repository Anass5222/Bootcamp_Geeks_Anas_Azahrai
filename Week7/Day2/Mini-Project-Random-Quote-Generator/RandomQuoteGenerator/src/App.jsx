
import React, { useState } from "react";
import quotes from "./QuotesDatabase";
import "./App.css";

// Different color themes
const themes = [
  {
    background: "#101827",
    glow: "rgba(167, 139, 250, 0.25)",
    quote: "#34305F",
    button: "#8B5CF6"
  },
  {
    background: "#102A2A",
    glow: "rgba(45, 212, 191, 0.25)",
    quote: "#145C54",
    button: "#0F766E"
  },
  {
    background: "#2B1B18",
    glow: "rgba(251, 146, 60, 0.25)",
    quote: "#7C2D12",
    button: "#C2410C"
  },
  {
    background: "#1F2447",
    glow: "rgba(96, 165, 250, 0.25)",
    quote: "#1E3A8A",
    button: "#2563EB"
  },
  {
    background: "#30203D",
    glow: "rgba(244, 114, 182, 0.25)",
    quote: "#831843",
    button: "#DB2777"
  },
  {
    background: "#183127",
    glow: "rgba(163, 230, 53, 0.20)",
    quote: "#365314",
    button: "#4D7C0F"
  }
];

// Generate an index different from the current one
function getRandomDifferentIndex(currentIndex, length) {
  if (length <= 1) {
    return currentIndex;
  }

  const randomIndex = Math.floor(
    Math.random() * (length - 1)
  );

  return randomIndex >= currentIndex
    ? randomIndex + 1
    : randomIndex;
}

function App() {

  // Current quote
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(
    () => Math.floor(Math.random() * quotes.length)
  );

  // Current theme
  const [themeIndex, setThemeIndex] = useState(
    () => Math.floor(Math.random() * themes.length)
  );

  const currentQuote = quotes[currentQuoteIndex];
  const currentTheme = themes[themeIndex];

  // Change quote and colors
  const handleNewQuote = () => {

    setCurrentQuoteIndex((previousIndex) =>
      getRandomDifferentIndex(
        previousIndex,
        quotes.length
      )
    );

    setThemeIndex((previousIndex) =>
      getRandomDifferentIndex(
        previousIndex,
        themes.length
      )
    );
  };

  return (
    <main
      className="app-shell"
      style={{
        "--page-bg": currentTheme.background,
        "--glow": currentTheme.glow,
        "--quote-color": currentTheme.quote,
        "--button-bg": currentTheme.button
      }}
    >

      {/* Decorative background shapes */}
      <div className="orb orb-one"></div>
      <div className="orb orb-two"></div>
      <div className="orb orb-three"></div>

      {/* Page heading */}
      <header className="page-heading">
        <div className="brand">
          <span className="brand-icon">✦</span>
          QUOTE STUDIO
        </div>

        <p>FRESH WORDS FOR A FRESH PERSPECTIVE</p>
      </header>

      {/* Main quote card */}
      <section className="quote-card">

        <div className="card-top">

          <span className="category-pill">
            <span className="status-dot"></span>
            DAILY INSPIRATION
          </span>

          <span className="quote-counter">
            {String(currentQuoteIndex + 1).padStart(2, "0")}
            {" / "}
            {String(quotes.length).padStart(2, "0")}
          </span>

        </div>

        {/* Decorative quotation mark */}
        <div className="quote-mark">“</div>

        {/* Quote */}
        <h1
          className="quote-text"
          aria-live="polite"
        >
          {currentQuote.quote}
        </h1>

        {/* Author */}
        <div className="author-block">

          <div className="author-avatar">
            {currentQuote.author.charAt(0)}
          </div>

          <div className="author-info">

            <p className="author-name">
              {currentQuote.author}
            </p>

            <p className="author-work">
              {currentQuote.work}
            </p>

          </div>

        </div>

        <div className="card-divider"></div>

        {/* Card footer */}
        <div className="card-footer">

          <p className="footer-label">
            WORDS TO REFLECT ON
          </p>

          <button
            className="new-quote-button"
            onClick={handleNewQuote}
          >
            <span>New quote</span>
            <span className="button-arrow">↗</span>
          </button>

        </div>

      </section>

      <footer className="page-footer">
        ONE CLICK. A NEW PERSPECTIVE.
      </footer>

    </main>
  );
}

export default App;


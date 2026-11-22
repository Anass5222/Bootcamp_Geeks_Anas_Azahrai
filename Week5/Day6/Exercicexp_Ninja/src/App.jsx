
import React, { Component } from "react";
import "./App.css";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const WEEKDAYS = [
  "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"
];

// Get the current date and time
const getCurrentDateTime = () => {
  const now = new Date();

  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    dayOfWeek: now.getDay(),
    dayOfMonth: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    second: now.getSeconds()
  };
};

const pad = (value) => String(value).padStart(2, "0");

class App extends Component {
  constructor(props) {
    super(props);

    this.state = getCurrentDateTime();
    this.timerId = null;
  }

  // Called when the component mounts
  componentDidMount() {
    this.updateClock();

    this.timerId = setInterval(() => {
      this.updateClock();
    }, 1000);
  }

  // Update all date and time values
  updateClock = () => {
    this.setState(getCurrentDateTime());
  };

  // Clear the interval when the component unmounts
  componentWillUnmount() {
    clearInterval(this.timerId);
  }

  // Display values around the circular clock
  renderRing(items, ringClass, activeIndex, formatter = (value) => value) {
    return items.map((value, index) => {
      const angle = (index / items.length) * 360;

      return (
        <span
          key={`${ringClass}-${index}`}
          className={`ring-label ${ringClass} ${
            index === activeIndex ? "active" : ""
          }`}
          style={{
            transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(calc(-1 * var(--radius)))`
          }}
        >
          {formatter(value)}
        </span>
      );
    });
  }

  render() {
    const {
      year,
      month,
      dayOfWeek,
      dayOfMonth,
      hour,
      minute,
      second
    } = this.state;

    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const minutes = Array.from({ length: 60 }, (_, i) => i);
    const seconds = Array.from({ length: 60 }, (_, i) => i);

    return (
      <div className="app">
        <div className="clock">

          {/* Current year - top left */}
          <div className="year-label">
            {year} <span>/ Year</span>
          </div>

          {/* Current month - bottom right */}
          <div className="month-label">
            {MONTHS[month]}
          </div>

          <div className="dial">

            {/* Months */}
            {this.renderRing(
              MONTHS,
              "ring-month",
              month
            )}

            {/* Days of the week */}
            {this.renderRing(
              WEEKDAYS,
              "ring-weekday",
              dayOfWeek
            )}

            {/* Days of the month */}
            {this.renderRing(
              days,
              "ring-day",
              dayOfMonth - 1,
              (value) => `${value} day`
            )}

            {/* Hours */}
            {this.renderRing(
              hours,
              "ring-hour",
              hour,
              (value) => `${pad(value)} hr`
            )}

            {/* Minutes */}
            {this.renderRing(
              minutes,
              "ring-minute",
              minute,
              (value) => `${pad(value)} min`
            )}

            {/* Seconds */}
            {this.renderRing(
              seconds,
              "ring-second",
              second,
              (value) => `${pad(value)} sec`
            )}

            {/* Current date and time in linear format */}
            <div className="center-display">
              <span>{MONTHS[month]}</span>
              <span>{WEEKDAYS[dayOfWeek]}</span>
              <span>{dayOfMonth} day</span>
              <span>{pad(hour)} hr</span>
              <span>{pad(minute)} min</span>
              <span>{pad(second)} sec</span>
            </div>

          </div>
        </div>
      </div>
    );
  }
}

export default App;

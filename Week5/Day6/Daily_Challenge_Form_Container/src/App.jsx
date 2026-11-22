
import React, { Component } from "react";
import FormComponent from "./FormComponent";
import "./App.css";

class App extends Component {
  constructor(props) {
    super(props);

    this.state = {
      firstName: "",
      lastName: "",
      age: "",
      gender: "",
      destination: "",
      nutsFree: false,
      lactoseFree: false,
      vegan: false
    };
  }

  // Handle changes in all inputs
  handleChange = (event) => {
    const target = event.target;
    const { name, value, type, checked } = target;

    this.setState({
      [name]: type === "checkbox" ? checked : value
    });
  };

  // Submit form and update URL
  handleSubmit = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams(formData);

    const newUrl = `${window.location.pathname}?${params.toString()}`;

    window.history.pushState({}, "", newUrl);
  };

  render() {
    return (
      <div className="app">
        <FormComponent
          formData={this.state}
          handleChange={this.handleChange}
          handleSubmit={this.handleSubmit}
        />
      </div>
    );
  }
}

export default App;


import React from "react";
import Customers from "./components/customers.jsx";
import "./styles.css";

function App() {
  return (
    <div className="app">
      <h1>Customer Management</h1>
      <p>Manage and view your customers</p>

      <Customers />
    </div>
  );
}

export default App;
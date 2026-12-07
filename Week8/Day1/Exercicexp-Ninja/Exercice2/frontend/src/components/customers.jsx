

import React, { Component } from "react";

class Customers extends Component {
  constructor(props) {
    super(props);

    this.state = {
      customers: [],
      loading: true,
      error: null
    };
  }

  componentDidMount() {
    fetch("http://localhost:3002/api/customers/")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Erreur HTTP : " + response.status);
        }

        return response.json();
      })
      .then((data) => {
        console.log("Customers received:", data);

        this.setState({
          customers: data,
          loading: false
        });
      })
      .catch((error) => {
        console.error(error);

        this.setState({
          error: error.message,
          loading: false
        });
      });
  }

  render() {
    const { customers, loading, error } = this.state;

    if (loading) {
      return <p>Loading customers...</p>;
    }

    if (error) {
      return <p>Error: {error}</p>;
    }

    return (
      <div className="customers-section">
        <h2>Our Customers</h2>
        <p>{customers.length} Customers</p>

        <div className="customer-list">
          {customers.map((customer) => (
            <div className="customer-card" key={customer.id}>
              <div className="avatar">
                {customer.firstName[0]}
                {customer.lastName[0]}
              </div>

              <div className="customer-info">
                <h3>
                  {customer.firstName} {customer.lastName}
                </h3>
                <p>Customer #{customer.id}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
}

export default Customers;



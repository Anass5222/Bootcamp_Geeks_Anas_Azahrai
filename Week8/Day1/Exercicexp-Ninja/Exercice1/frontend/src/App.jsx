import React, { Component } from "react";
import "./styles.css";

class App extends Component {
  constructor(props) {
    super(props);

    // Initialisation du state
    this.state = {
      users: [],
      loading: true,
      error: null
    };
  }

  // Récupération des données après le chargement du composant
  componentDidMount() {
    fetch("/users")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Erreur lors de la récupération des utilisateurs");
        }

        return response.json();
      })
      .then((data) => {
        // Enregistrement des données dans le state
        this.setState({
          users: data,
          loading: false
        });
      })
      .catch((error) => {
        this.setState({
          error: error.message,
          loading: false
        });
      });
  }

  render() {
    const { users, loading, error } = this.state;

    if (loading) {
      return <h2>Loading users...</h2>;
    }

    if (error) {
      return <h2>{error}</h2>;
    }

    return (
      <div className="container">
        <h1>Users List</h1>

        <ul>
          {users.map((user) => (
            <li key={user.id}>
              {user.username}
            </li>
          ))}
        </ul>
      </div>
    );
  }
}

export default App;
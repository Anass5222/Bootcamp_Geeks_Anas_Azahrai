componentDidMount() {
  fetch("/api/customers/")
    .then((response) => {
      if (!response.ok) {
        throw new Error("Erreur API : " + response.status);
      }

      return response.json();
    })
    .then((data) => {
      this.setState({
        customers: data,
        loading: false
      });
    })
    .catch((error) => {
      console.error("Fetch error:", error);

      this.setState({
        error: error.message,
        loading: false
      });
    });
}
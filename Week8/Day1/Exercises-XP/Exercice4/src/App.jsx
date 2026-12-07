
import React from "react";

function App() {
  const WEBHOOK_URL = "https://webhook.site/340a2b9d-d55e-4925-a23c-ba19bb537525";

  const postData = async () => {
    const data = {
      key1: "myusername",
      email: "mymail@gmail.com",
      name: "Isaac",
      lastname: "Doe",
      age: 27
    };

    try {
      const response = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      });

      console.log("Response:", response);

      const result = await response.text();
      console.log("Response body:", result);

    } catch (error) {
      console.error("Error:", error);
    }
  };

  return (
    <div className="container">
      <button onClick={postData}>
        Press me to post some data
      </button>
    </div>
  );
}

export default App;

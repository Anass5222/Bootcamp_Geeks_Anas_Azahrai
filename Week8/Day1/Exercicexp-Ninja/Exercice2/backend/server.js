const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());

const PORT = 3002;


const customers = [
  { id: 1, firstName: "John", lastName: "Doe" },
  { id: 2, firstName: "Jane", lastName: "Doe" },
  { id: 3, firstName: "Ziv", lastName: "Chen" },
  { id: 4, firstName: "Isaac", lastName: "Groisman" },
  { id: 5, firstName: "Avner", lastName: "Maman" },
  { id: 6, firstName: "Megan", lastName: "Dreyfuss" }
];

app.get("/api/customers/", (req, res) => {
  console.log("GET /api/customers");
  res.json(customers);
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});


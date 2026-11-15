// app.js
const express = require('express');
const booksRouter = require('./routes/books');

const app = express();
const PORT = 3000;

// Parse JSON request bodies
app.use(express.json());

// Mount the books router at /books
app.use('/books', booksRouter);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
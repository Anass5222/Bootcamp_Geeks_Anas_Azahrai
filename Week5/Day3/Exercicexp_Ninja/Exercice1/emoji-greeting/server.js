const express = require('express');
const greetingRouter = require('./routes/greeting');

const app = express();
const PORT = 3000;

// Read data sent by HTML forms
app.use(express.urlencoded({ extended: false }));

// Serve CSS and other static files from public/
app.use(express.static('public'));

// Connect the greeting router
app.use('/', greetingRouter);

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
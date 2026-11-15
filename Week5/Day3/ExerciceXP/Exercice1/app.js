const express = require('express');
const app = express();
const PORT = 3000;

const indexRouter = require('./project/routes/index');

app.use('/', indexRouter);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
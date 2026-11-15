
const express = require("express");
const session = require("express-session");
const path = require("path");

const quizRouter = require("./routes/quiz");

const app = express();

// Lire les données envoyées par les formulaires HTML
app.use(express.urlencoded({ extended: false }));

// Gérer les sessions des joueurs
app.use(
  session({
    secret: process.env.SESSION_SECRET || "development-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 1000,
    },
  })
);

// Accéder aux fichiers CSS du dossier public
app.use(express.static(path.join(__dirname, "public")));

// Utiliser les routes du quiz
app.use("/quiz", quizRouter);

// Démarrer le serveur
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

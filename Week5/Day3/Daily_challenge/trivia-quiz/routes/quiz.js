
const express = require("express");
const router = express.Router();

const triviaQuestions = require("../data/questions");

// Fonction pour créer la structure HTML des pages
function createPage(content) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Trivia Quiz Game</title>
      <link rel="stylesheet" href="/style.css">
    </head>
    <body>
      ${content}
    </body>
    </html>
  `;
}

// Fonction pour afficher une question
function displayQuestion(index, feedback = null) {
  const currentQuestion = triviaQuestions[index];

  let feedbackHTML = "";

  if (feedback) {
    feedbackHTML = `
      <div class="feedback ${feedback.type}">
        ${feedback.message}
      </div>
    `;
  }

  return createPage(`
    <main class="container">
      <div class="card">

        <p class="progress">
          Question ${index + 1} / ${triviaQuestions.length}
        </p>

        <h1>${currentQuestion.question}</h1>

        ${feedbackHTML}

        <form action="/quiz" method="POST">

          <label for="answer">Your answer:</label>

          <input
            type="text"
            id="answer"
            name="answer"
            placeholder="Enter your answer..."
            required
            autocomplete="off"
          >

          <button type="submit">Submit Answer</button>

        </form>

      </div>
    </main>
  `);
}

// GET /quiz : démarrer ou recommencer le quiz
router.get("/", (req, res) => {

  // Initialiser le quiz dans la session du joueur
  req.session.quiz = {
    currentIndex: 0,
    score: 0,
    lastFeedback: null,
    finished: false,
  };

  res.send(displayQuestion(0));
});

// POST /quiz : vérifier la réponse et passer à la question suivante
router.post("/", (req, res) => {

  const quiz = req.session.quiz;

  // Vérifier que le quiz a bien commencé
  if (!quiz || quiz.finished) {
    return res.redirect("/quiz");
  }

  // Récupérer la question actuelle
  const currentQuestion = triviaQuestions[quiz.currentIndex];

  // Récupérer la réponse du joueur
  const userAnswer =
    typeof req.body.answer === "string"
      ? req.body.answer.trim()
      : "";

  // Comparer les réponses sans tenir compte des majuscules
  const isCorrect =
    userAnswer.toLowerCase() ===
    currentQuestion.answer.toLowerCase();

  // Vérifier la réponse et mettre à jour le score
  if (isCorrect) {

    quiz.score++;

    quiz.lastFeedback = {
      type: "correct",
      message: "Correct answer! Well done!",
    };

  } else {

    quiz.lastFeedback = {
      type: "incorrect",
      message: `Incorrect answer! The correct answer is: ${currentQuestion.answer}`,
    };

  }

  // Passer à la question suivante
  quiz.currentIndex++;

  // Vérifier si toutes les questions sont terminées
  if (quiz.currentIndex >= triviaQuestions.length) {

    quiz.finished = true;

    return res.redirect("/quiz/score");
  }

  // Afficher la prochaine question avec le feedback
  res.send(
    displayQuestion(quiz.currentIndex, quiz.lastFeedback)
  );

});

// GET /quiz/score : afficher le score final
router.get("/score", (req, res) => {

  const quiz = req.session.quiz;

  // Vérifier que le quiz est terminé
  if (!quiz || !quiz.finished) {
    return res.redirect("/quiz");
  }

  const percentage = Math.round(
    (quiz.score / triviaQuestions.length) * 100
  );

  const feedbackHTML = `
    <div class="feedback ${quiz.lastFeedback.type}">
      ${quiz.lastFeedback.message}
    </div>
  `;

  res.send(createPage(`
    <main class="container">
      <div class="card">

        <h1>Quiz Completed!</h1>

        ${feedbackHTML}

        <h2>Your final score:</h2>

        <p class="score">
          ${quiz.score} / ${triviaQuestions.length}
        </p>

        <p>You got ${percentage}% correct answers.</p>

        <a href="/quiz" class="restart">
          Play Again
        </a>

      </div>
    </main>
  `));

});

module.exports = router;

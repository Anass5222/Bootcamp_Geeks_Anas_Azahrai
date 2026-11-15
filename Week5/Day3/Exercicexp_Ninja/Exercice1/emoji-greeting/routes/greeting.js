const express = require('express');
const router = express.Router();

// List of available emojis
const emojis = ["😀", "🎉", "🌟", "🎈", "👋"];

// Protect the page from HTML injection
function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (character) => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return characters[character];
    });
}

// Generate the HTML form
function renderForm(error = "") {
    const emojiOptions = emojis.map((emoji) => {
        return `<option value="${emoji}">${emoji}</option>`;
    }).join("");

    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Emoji Greeting</title>
            <link rel="stylesheet" href="/style.css">
        </head>
        <body>
            <div class="container">
                <h1>Welcome! 👋</h1>
                <p>Enter your name and choose your favorite emoji.</p>

                ${error ? `<p class="error">${error}</p>` : ""}

                <form action="/greet" method="POST">
                    <label for="name">Your name:</label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        placeholder="Enter your name"
                        maxlength="50"
                        required
                    >

                    <label for="emoji">Choose an emoji:</label>
                    <select id="emoji" name="emoji">
                        ${emojiOptions}
                    </select>

                    <button type="submit">Say Hello!</button>
                </form>
            </div>
        </body>
        </html>
    `;
}

// Generate the personalized greeting
function renderGreeting(name, emoji) {
    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Your Greeting</title>
            <link rel="stylesheet" href="/style.css">
        </head>
        <body>
            <div class="container">
                <h1>Hello, ${escapeHtml(name)} ${emoji}</h1>
                <p>Welcome to our Emoji Greeting application!</p>
                <a href="/">Go Back</a>
            </div>
        </body>
        </html>
    `;
}

// GET / - Display the form
router.get('/', (req, res) => {
    res.send(renderForm());
});

// POST /greet - Process the form
router.post('/greet', (req, res) => {
    const name = typeof req.body.name === 'string'
        ? req.body.name.trim()
        : '';

    const emoji = req.body.emoji;

    // Validate the name
    if (!name) {
        return res.status(400).send(
            renderForm("Please enter your name.")
        );
    }

    if (name.length > 50) {
        return res.status(400).send(
            renderForm("Your name must be 50 characters or fewer.")
        );
    }

    // Validate the selected emoji
    if (!emojis.includes(emoji)) {
        return res.status(400).send(
            renderForm("Please choose a valid emoji.")
        );
    }

    // Display personalized greeting
    res.send(renderGreeting(name, emoji));
});

module.exports = router;
# Exercise 5: Prompt Refinement Challenge – Control the Style, Structure, and Length

## Scenario
- **Product:** **PulseOne Mini** (smartwatch)
- **Channel:** Email marketing campaign blurb
- **Required Constraints:**
  - Friendly tone
  - Bullet point format
  - Max 50 words total
  - Must mention: **battery life**, **fitness tracking**, and **Bluetooth compatibility**

---

## Task 1: Initial Prompt (Enforcing All Constraints)

Act as an email marketing copywriter for a wearable tech brand. Write a friendly, engaging product blurb for our new smartwatch, the PulseOne Mini, to use in an email campaign. Use a bullet point format, keep the entire response at a maximum of 50 words total, and make sure to mention battery life, fitness tracking, and Bluetooth compatibility.

---

## Task 2: Sample Run & Evaluation

### Initial Output (51 words)
> Meet the PulseOne Mini, your new favorite everyday companion designed to keep up with your busy lifestyle!
> - Enjoy dependable battery life that powers you through the whole week.
> - Stay motivated with smart fitness tracking for every workout and daily goal.
> - Connect effortlessly with seamless Bluetooth compatibility across all your favorite devices.

### Evaluation Checklist
1. **Did the model stick to the word count?** **No** — The response is **51 words** (slightly over the 50-word limit because of the long 17-word intro sentence).
2. **Were all 3 product features mentioned?** **Yes** — *battery life*, *fitness tracking*, and *Bluetooth compatibility* are all included.
3. **Is the tone friendly and engaging?** **Yes** — Warm, upbeat email-friendly wording (*"your new favorite everyday companion"*, *"Stay motivated"*).

---

## Task 3: Refined Prompt (Stronger Constraint Language) & Verified Output

### Refined Prompt

Act as an email marketing copywriter for our wearable tech brand. Write a friendly, upbeat email product blurb for our new smartwatch, the PulseOne Mini.

Strictly follow these formatting and length rules:
- Write 1 short intro line (max 10 words) followed by exactly 3 concise bullet points.
- Do not exceed 50 words total across the entire output. Count all words before answering.
- Explicitly mention: battery life, fitness tracking, and Bluetooth compatibility.
- Do not add any extra title, greeting, or closing text.

### Verified Output (42 words)
> Say hello to the PulseOne Mini, your new everyday companion!
> - Enjoy reliable battery life that keeps up with your busiest days.
> - Reach your goals with smart fitness tracking built for every move.
> - Pair effortlessly thanks to seamless Bluetooth compatibility with your devices.

### Re-Evaluation Checklist
- **Word count:** **42 words** — **Pass** (strictly under the 50-word max).
- **All 3 features mentioned:** *battery life*, *fitness tracking*, *Bluetooth compatibility* — **Pass**.
- **Tone & format:** Friendly, engaging email blurb in **3 bullet points** — **Pass**.
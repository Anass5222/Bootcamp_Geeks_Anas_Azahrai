# Exercise 2: Multi-Part Prompt for Quiz Generation

## Scenario
- **Role:** Educational Prompt Designer supporting a 7th-grade science teacher
- **Source Material:** A short uploaded article on volcanic eruptions
- **Target Audience:** Students aged **11–13** (7th grade)

---

## Task 1: Complete Multi-Part Prompt

ROLE: Act as an enthusiastic 7th-grade science teacher creating classroom materials for 11–13-year-old students.

CONTEXT: I have uploaded a short science article about volcanic eruptions. The content will be presented in class using Google Slides.

TASK:
1. Summarize the main ideas of the article in exactly 2 simple bullet points using plain, age-appropriate language.
2. Create 3 age-appropriate multiple-choice questions based on the article. Each question must have 3 answer choices (A, B, C): 1 correct answer and 2 plausible distractors.


FORMAT:
- Use a friendly, encouraging tone and simple vocabulary suitable for 11–13-year-olds.
- Organize the output in a clean, slide-by-slide format ready to copy into Google Slides:
  - **Slide 1: Volcanic Eruptions – Quick Summary** (title + the 2 bullet points)
  - **Slide 2: Question 1** (question + options A, B, C)
  - **Slide 3: Question 2** (question + options A, B, C)
  - **Slide 4: Question 3** (question + options A, B, C)
  - **Slide 5: Answer Key** (list the correct option and a 1-sentence friendly explanation for each question)


---

## Task 2: Comparison vs. Vague Prompt (`“Make a quiz for kids about this article.”`)

### 3 Key Ways the Optimized Prompt Prevents Irrelevant or Low-Quality Output

1. **Eliminates Audience & Tone Ambiguity (*Salty Prompts* + *Paraphrasing for Accessibility*):**
   *"Kids"* is vague—ChatGPT could write for 6-year-olds or 16-year-olds. Specifying **7th-grade students (11–13 years old)**, **simple vocabulary**, and a **friendly, encouraging tone** ensures the reading level and voice fit the classroom.

2. **Controls Structure & Measurable Quantities (*Output Control* + *Length Control*):**
   The vague prompt does not specify how many questions, how many choices, or what format to use, often resulting in a wall of text or inconsistent question types. Requesting **2 simple bullet points**, **3 MCQs with 1 correct answer + 2 distractors**, and a **slide-by-slide Google Slides layout** makes the output immediately usable.

3. **Reduces Hallucinations & Off-Topic Questions (*Grounding / Boundaries*):**
   Instructing the model to base the summary and questions **strictly on the uploaded article** prevents it from inventing external geology facts that students have not read yet.
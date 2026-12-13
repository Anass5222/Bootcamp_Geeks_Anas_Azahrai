# Exercise 1: Rewrite and Optimize a Vague Prompt

## Scenario
- **Role:** AI Prompt Engineer at a productivity startup
- **Goal:** Create a LinkedIn post promoting the new focus app **FlowNest**
- **Original vague prompt:**
  > “Write something about productivity tips.”

---

## Task 1: 3 Critical Issues with the Original Prompt

1. **No Role, Brand Voice, or Tone (*Role Prompting* & *Salty Prompts*):**
   LLMs default to a neutral, generic tone. Without specifying a persona or tone keywords (e.g., *encouraging, clear, professional*), the output will not reflect FlowNest's brand identity.

2. **Missing Context and Target Users (*Be Specific* & *RCTF — Context*):**
   The prompt fails to mention **FlowNest**, its core value (helping users stay focused without distractions), or the target audience (e.g., busy remote professionals). Without context, the model guesses and produces generic advice.

3. **No Platform Format, Length Limit, or Engagement Goal (*Output Control* & *Length Control*):**
   The prompt does not specify that the output must be a **LinkedIn post**, how it should be structured (hook, bullet points, call-to-action), or a measurable word/character limit (e.g., *under 150 words*). As a result, it may produce a long, unfocused paragraph unsuitable for LinkedIn engagement.

---

## Task 2 & Task 3: Rewritten, Optimized, and Reusable Prompt

Act as a social media marketing specialist and productivity coach promoting our new focus app, FlowNest, to busy remote professionals. Write an engaging LinkedIn post that gives 3 actionable productivity tips for maintaining deep focus and naturally connects each tip to how FlowNest helps users stay distraction-free. Use an encouraging, clear, and professional tone. Start with a strong 1-sentence hook, format the 3 tips as concise bullet points, end with an open question as a call-to-action to spark comments, and keep the entire post under 150 words.


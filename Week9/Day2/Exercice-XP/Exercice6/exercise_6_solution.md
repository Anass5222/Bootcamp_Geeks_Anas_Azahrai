# Exercise 6: Hallucination Spotting and Mitigation

## Scenario
- **Task:** Summarize a peer-reviewed article on climate change and marine biodiversity
- **Hallucination Detected:** ChatGPT inserted *"Over 50% of marine species are projected to go extinct by 2050."* even though that claim does not appear in the source article.

---

## Task 1: Precise Grounded Prompt (Using Only the Provided Text)

ROLE: You are a scientific research assistant summarizing peer-reviewed literature accurately.

CONTEXT: I am providing a peer-reviewed article on climate change and marine biodiversity below.

TASK: Summarize the article's main findings in 3–5 concise bullet points.

BOUNDARIES: Base your summary strictly and exclusively on the text provided below. Do not use any external knowledge, outside statistics, or assumptions, and do not fill in missing details.



---

## Task 2: Rewritten Prompt with Verification Language

ROLE: You are a scientific research assistant summarizing peer-reviewed literature with strict factual accuracy.

CONTEXT: I am providing a peer-reviewed article on climate change and marine biodiversity below.

TASK: Summarize the main findings of the article in 3–5 concise bullet points.

VERIFICATION & GROUNDING RULES:
- Only include claims, findings, and statistics explicitly stated in the article.
- Do not introduce external studies, projections, or background knowledge.
- Before finalizing your summary, verify that every sentence and number is directly supported by the provided text.
- If any detail is missing or uncertain, state: "The information is not available in the provided article."

---

## Task 3: 2 Mitigation Strategies Used

1. **Strict Source Grounding (Grounding Phrases & Narrow Scope):**
   Constraining the model to rely *only* on the provided article and explicitly prohibiting external knowledge or outside statistics prevents it from pulling unverified claims from its training data.
2. **Self-Verification & Explicit Uncertainty Fallback:**
   Requiring the model to verify every claim against the source text before finalizing—and instructing it to state *"The information is not available"* when uncertain—reduces confident fabrication.

---

## Task 4: 2 High-Risk Professional Domains for Hallucinations

1. **Healthcare:**
   If an AI model fabricates medication dosages, drug interactions, symptoms, or clinical findings, clinicians or patients could rely on false medical information, leading to misdiagnosis, unsafe treatment decisions, and direct harm to patient health.
2. **Legal:**
   If an AI model invents court precedents, misquotes statutes, or fabricates contract obligations, lawyers and organizations risk filing inaccurate legal briefs, breaching compliance rules, incurring sanctions, and suffering severe legal or financial liability.
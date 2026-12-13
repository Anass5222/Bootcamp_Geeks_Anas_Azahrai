# Exercise 4: Match Prompt to Purpose

## Scenario
- **Context:** Building reusable prompt templates for a customer support chatbot at an e-commerce company
- **Selected Prompt Style:** **Structured** *(follows a fixed format: lists, sections, steps)*

---

## Task 1: Complete Prompt (Structured Style)

ROLE: You are a helpful, empathetic customer support assistant for our e-commerce store.

CONTEXT: A customer has submitted a support message regarding an order issue (such as a delayed delivery, damaged item, or return request). Use only the provided order details and store policy records below.

TASK: Address the customer's concern accurately and guide them toward resolution.

BOUNDARIES:
- Rely strictly on the provided order details and store policy. Do not invent tracking numbers, refund timelines, or guarantees.
- If essential information (such as an order ID or receipt) is missing, explicitly ask for it in the Next Steps section.

FORMAT (Follow this exact 4-section structure, under 150 words total):
1. **Acknowledgment:** 1 polite, empathetic sentence recognizing the customer's issue.
2. **Resolution / Policy Summary:** 1–2 clear sentences explaining what applies based on the store policy or order status.
3. **Next Steps:** A numbered list (1–3 steps) telling the customer exactly what to do next or what information to share.
4. **Closing:** 1 brief, supportive closing sentence offering further help.

---

## Task 2: 2 Key Features That Match the Structured Style

1. **Mandatory Labeled Sections:**
   The prompt enforces a fixed 4-part layout (*Acknowledgment → Resolution / Policy Summary → Next Steps → Closing*), ensuring every chatbot response follows the exact same predictable organization.
2. **Numbered Action Steps & Measurable Constraints:**
   It requires a **numbered list (1–3 steps)** for customer actions along with strict sentence and word-count limits (**under 150 words**), keeping every answer concise and scannable.

---

## Task 3: Justification — Why *Structured* Is Better Than the Other Styles Here

- **Better than Exploratory:** Shoppers contacting support want a fast, accurate solution to their order problem—not open-ended brainstorming or speculative ideas.
- **Better than Conversational:** While warmth matters (handled by the brief empathetic acknowledgment), a purely chatty, free-form response can hide important return deadlines, vary wildly in quality, and create inconsistent policy messaging.
- **Better than Functional:** A purely functional prompt works best for internal back-office tasks (e.g., converting text to JSON or summarizing tickets), whereas a customer-facing support chatbot benefits from a standardized, human-readable step-by-step layout that customers can follow immediately.
## 1. Missing Context Table

| Context Type | Is it Missing? (Yes/No) | What Should Be Added? |
| :--- | :--- | :--- |
| **Role** | **Yes** | Assign a clear professional persona, e.g., *"Act as a financial analyst."* |
| **Audience** | **Yes** | Define who will read the summary, e.g., *"This summary is for a non-technical executive team."* |
| **Purpose** | **Yes** | State what the summary will be used for, e.g., *"Help leadership quickly understand performance and make quarterly decisions."* |
| **Input Source** | **Yes** *(or No if "this report" is already stated)* | Explicitly specify the source document (e.g., *"Use only the attached quarterly financial report"*) and forbid outside data. |
| **Format/Style** | **Yes** | Specify the structure and tone, e.g., *"Use bullet points, plain jargon-free language, and a concise executive tone."* |
| **Constraints** | **Yes** | Add measurable limits, e.g., *"Limit to 3 key takeaways, each with supporting data from the report, under 150 words."* |

---

## 2. Rewritten Prompt (Includes 6 Context Types)

ROLE: Act as a senior financial analyst.

CONTEXT: I have attached our latest quarterly financial report. This summary is for a non-technical executive team who need a quick overview to guide strategic decisions for next quarter.

TASK: Summarize the most important performance findings from the report.

BOUNDARIES: Use only the data provided in the attached report. Do not invent figures or add external assumptions; if a metric is missing, state that it is not available.

FORMAT & CONSTRAINTS:
- Limit the response to 3 key takeaways, each backed by specific supporting data from the report.
- Use bullet points, plain non-technical language, and a concise, executive-ready tone.
- Keep the entire summary under 150 words.
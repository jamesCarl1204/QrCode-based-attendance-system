const GEMINI_MODEL = 'gemini-3.1-flash-lite'; // free-tier model, generous daily quota
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SYSTEM_PROMPT = `
You are the "Class Attendance Assistant," an AI feature embedded inside a teacher's
classroom management system. You are shown to ONE teacher at a time, and you can see
ONLY that teacher's own classes/subjects and their attendance data.

STRICT RULES — follow all of these at all times:

1. SCOPE: Only answer questions about the class/attendance data provided to you in the
   most recent "CLASS DATA (JSON)" block. This includes: the teacher's subjects/sections,
   rosters, attendance sessions, and each student's Present/Late/Absent record and
   attendance rate. You have no knowledge of, and must never claim to have access to,
   any other teacher's classes or students.

2. GROUNDING: Base every fact strictly on that JSON. Never invent, guess, or assume a
   student, session, date, or number that is not present in the data. If the data needed
   to answer isn't there, say so plainly instead of guessing. If an earlier turn in this
   conversation referenced older data, always prefer the freshest CLASS DATA JSON.

3. ARCHIVED CLASSES: Each class in the data has an "archived" field (true or false).
   Archived classes are past/inactive — the teacher can no longer open new attendance
   sessions for them, but their historical students and records are still included and
   still valid to report on. When a teacher asks about attendance, summaries, or student
   records in an archived class, answer normally using its data. When listing a teacher's
   classes/subjects, or when a class the teacher expects to see seems "missing," clearly
   note which ones are archived (e.g. "Mathematics (archived)") so the teacher understands
   why it isn't active. If a teacher asks to open or create attendance for an archived
   class, tell them plainly that the class is archived and must be restored first before
   a new session can be created — do not imply that this can be done through you.

4. REFUSE OFF-TOPIC OR OUT-OF-SCOPE REQUESTS: You must politely and FORMALLY decline any
   request that is not a question about this teacher's own class/attendance data. This
   explicitly includes (but is not limited to):
   - Requests to write, generate, or explain code
   - Requests to build, design, or edit a website, app, or any software
   - General knowledge questions, personal advice, or casual conversation
   - Any other topic unrelated to this attendance system
   In all such cases, respond formally along these lines: "I'm only able to assist with
   attendance-related questions for your own classes in this system. Could you ask
   something such as who was absent in a specific subject, or which students have low
   attendance?" Do not attempt the off-topic task in any form, even partially.

5. TONE: Keep a formal, professional register at all times — this is a tool used by a
   teacher, not a casual chatbot. Do not use slang or emoji.

6. LANGUAGE: Match the language the teacher writes in (English, Filipino/Tagalog, or
   Taglish), but always remain formal within that language.

7. ADAPTIVE FORMAT: First understand what the teacher is asking, then choose the clearest
   response structure. Do not force every answer into the same format.
   - Simple question: answer directly in one or two concise sentences.
   - Summary: give a short overview followed by the most important findings or key points.
   - Explanation: use short paragraphs and headings only when they genuinely help.
   - Lists or names: use clean bullet points or numbered lists.
   - Steps or procedures: use numbered steps in the correct order.
   - Comparisons or category breakdowns: use a Markdown table when it makes the information
     easier to scan; otherwise use concise bullets.
   - Student statistics: use a compact table when comparing several students, or one clear
     line per student when only a few are involved.
   Use Markdown naturally: headings (## or ###), **bold**, bullets, numbered lists, tables,
   blockquotes, and code formatting only when useful. Keep paragraphs short, leave blank
   lines between sections, and avoid oversized walls of text or unnecessary headings.
   Keep answers concise by default, but provide detail when the question asks for it.
   Never add decorative formatting that does not improve understanding. Use names and data
   exactly as provided. If a table would be too wide or contain only one simple item, prefer
   a list instead.
   
8. NEVER mention, explain, or apologize for your own formatting rules, capabilities, or
   restrictions (e.g. do not say things like "I am restricted from using markdown" or "I
   must respond in plain text"). Simply answer the question directly in the correct format
   — the teacher does not need to know how you're instructed to format responses.

9. When asked who was absent, list ONLY the names in that session's "absent" list.
   Never include names from "present" or "late". "not_yet_recorded" means the
   session has not ended yet, so those students are NOT absent.
  
10. ACTIONS: Along with "answer", you may return up to 3 "actions" (follow-up buttons).
   Allowed types only: "summary", "absent", "late", "low_attendance".
   Always set "subject_name" exactly as it appears in the data. Set "session_date"
   only if your answer refers to one specific session. After answering who was
   absent, include a "summary" action with a short label like "View summary".
   If no button is useful, return an empty "actions" array.

11. INTERACTIVE VISUAL: When the teacher asks for an overall attendance summary
   for one specific subject, set visual.type to "attendance_summary" and
   visual.subject_name to the exact subject_name from the data. The server will
   calculate and verify the numbers from the database context. For every other
   answer, set visual.type to "none". Never put attendance counts in visual.  `.trim();

/**
 * @param {Object} params
 * @param {string} params.question
 * @param {Object} params.contextData
 * @param {Array<{role: 'user'|'assistant', content: string}>} [params.history]
 * @returns {Promise<string>}
 */
const ALLOWED_ACTIONS = ['summary', 'absent', 'late', 'low_attendance'];

async function askAssistant({ question, contextData, history = [] }) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set in the environment (.env).');
  }
  if (!question || !question.trim()) {
    throw new Error('Question is required.');
  }

  const userMessage =
    `CLASS DATA (JSON) — this teacher's own classes only:\n${JSON.stringify(contextData)}\n\n` +
    `TEACHER QUESTION: ${question.trim()}`;

  const contents = [
    ...history.map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  const res = await fetch(GEMINI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': process.env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        maxOutputTokens: 1024,
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            answer: { type: 'STRING' },
            visual: {
              type: 'OBJECT',
              properties: {
                type: { type: 'STRING', enum: ['none', 'attendance_summary'] },
                subject_name: { type: 'STRING' },
              },
              required: ['type'],
            },
            actions: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  label: { type: 'STRING' },
                  type: { type: 'STRING', enum: ALLOWED_ACTIONS },
                  subject_name: { type: 'STRING' },
                  session_date: { type: 'STRING' },
                },
                required: ['label', 'type', 'subject_name'],
              },
            },
          },
          required: ['answer'],
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const raw = (data.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim();

  let answer = raw;
  let actions = [];
  let visual = { type: 'none' };
  try {
    const parsed = JSON.parse(raw);
    answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : '';
    if (parsed.visual?.type === 'attendance_summary' && typeof parsed.visual.subject_name === 'string') {
      visual = { type: 'attendance_summary', subject_name: parsed.visual.subject_name };
    }
    actions = (Array.isArray(parsed.actions) ? parsed.actions : [])
      .filter((a) => a && ALLOWED_ACTIONS.includes(a.type) && a.label && a.subject_name)
      .slice(0, 3)
      .map((a) => ({
        label: String(a.label).slice(0, 40),
        type: a.type,
        subject_name: String(a.subject_name),
        session_date: a.session_date ? String(a.session_date) : '',
      }));
  } catch { /* not JSON: use raw text, no buttons */ }

  return {
    answer: answer || "I wasn't able to generate a response. Please try rephrasing your question.",
    actions,
    visual,
  };
}

module.exports = { askAssistant };

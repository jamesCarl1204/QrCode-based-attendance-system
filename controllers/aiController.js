const aiModel = require('../models/aiModel');
const { askAssistant } = require('../services/aiService');
const { buildTeacherAIContext } = require('../services/aiContextService');
const { fail, serverError } = require('../utils/response');

async function getHistory(req, res) {
  try {
    const messages = await aiModel.history(req.session.user.id, 100);
    return res.json({ success: true, messages });
  } catch (err) {
    return serverError(res, 'AI history error', err);
  }
}

async function ask(req, res) {
  const { question } = req.body || {};
  if (!question || !question.trim()) return fail(res, 400, 'Question is required.');

  try {
    const teacherId = req.session.user.id;
    const history = await aiModel.recent(teacherId, 20);
    while (history.length && history[0].role !== 'user') history.shift();

    const contextData = await buildTeacherAIContext(teacherId);
    const { answer, actions, visual } = await askAssistant({ question: question.trim(), contextData, history });

    let interactive = null;
    if (visual?.type === 'attendance_summary' && visual.subject_name) {
      const matchedClass = (contextData.classes || []).find(
        (item) => item.subject_name === visual.subject_name
      );
      if (matchedClass) {
        const totals = (matchedClass.studentSummary || []).reduce((sum, student) => ({
          present: sum.present + Number(student.present || 0),
          late: sum.late + Number(student.late || 0),
          absent: sum.absent + Number(student.absent || 0),
        }), { present: 0, late: 0, absent: 0 });
        interactive = {
          type: 'attendance_summary',
          subject_name: matchedClass.subject_name,
          section: matchedClass.section,
          ...totals,
          total: totals.present + totals.late + totals.absent,
        };
      }
    }

    await aiModel.saveExchange(teacherId, question.trim(), answer);
    return res.json({ success: true, answer, actions, interactive });
  } catch (err) {
    return serverError(res, 'AI ask error', err, 'The AI assistant could not respond right now. Please try again.');
  }
}

async function clearHistory(req, res) {
  try {
    await aiModel.clear(req.session.user.id);
    return res.json({ success: true });
  } catch (err) {
    return serverError(res, 'AI clear error', err);
  }
}

module.exports = { getHistory, ask, clearHistory };

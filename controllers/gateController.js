const crypto = require('crypto');
const gateModel = require('../models/gateModel');
const studentModel = require('../models/studentModel');
const { sendGateNotification } = require('../services/emailService');
const { phDate, phTime } = require('../utils/helpers');
const { fail, serverError } = require('../utils/response');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = ['entry', 'exit'];
const newCode = (type) => \`GATE-\${type.toUpperCase()}-\${crypto.randomBytes(8).toString('hex').toUpperCase()}\`;

async function getQr(req, res) {
  try {
    let codes = await gateModel.getQrCodes();
    for (const type of TYPES) if (!codes[type]) await gateModel.createQrIfMissing(type, newCode(type));
    codes = await gateModel.getQrCodes();
    return res.json({ success: true, entry: codes.entry, exit: codes.exit });
  } catch (err) { return serverError(res, 'Get gate QR error', err); }
}

async function getStatus(req, res) {
  try { return res.json({ success: true, ...(await gateModel.getGateState()) }); }
  catch (err) { return serverError(res, 'Get gate status error', err); }
}

async function openGate(req, res) {
  try { return res.json({ success: true, ...(await gateModel.setGateOpen(true)) }); }
  catch (err) { return serverError(res, 'Open gate error', err); }
}

async function closeGate(req, res) {
  try { return res.json({ success: true, ...(await gateModel.setGateOpen(false)) }); }
  catch (err) { return serverError(res, 'Close gate error', err); }
}

async function regenerateQr(req, res) {
  const { type } = req.body || {};
  if (!TYPES.includes(type)) return fail(res, 400, 'Invalid QR type.');
  try {
    const code = newCode(type);
    await gateModel.setQrCode(type, code);
    return res.json({ success: true, type, code });
  } catch (err) { return serverError(res, 'Regenerate gate QR error', err); }
}

async function listLogs(req, res) {
  const date = req.query.date || phDate();
  if (!DATE_RE.test(date)) return fail(res, 400, 'Invalid date.');
  try {
    const rows = await gateModel.listByDate(date);
    const lastType = new Map();
    rows.forEach((r) => lastType.set(r.student_id, r.type));
    const inside = [...lastType.values()].filter((t) => t === 'entry').length;
    return res.json({
      success: true, date,
      summary: { entries: rows.filter((r) => r.type === 'entry').length, exits: rows.filter((r) => r.type === 'exit').length, inside },
      logs: rows.reverse(),
    });
  } catch (err) { return serverError(res, 'Gate logs error', err); }
}

async function scanGate(req, res) {
  const { code } = req.body || {};
  if (!code || !code.trim()) return fail(res, 400, 'Invalid QR code.');
  try {
    const qr = await gateModel.findQrByCode(code.trim().toUpperCase());
    if (!qr) return fail(res, 404, 'Gate QR not recognized. Ask the admin to verify the displayed Gate QR.');
    const type = qr.type;
    const studentId = req.session.user.id;
    const today = phDate();
    const time = phTime();
    const result = await gateModel.recordScan({ studentId, type, date: today, time });
    if (result.error === 'closed') return fail(res, 403, 'The school gate is currently closed. Scanning is disabled.');
    if (result.error === 'already_scanned') return fail(res, 409, \`Your \${type} scan is already recorded for this gate session.\`);
    if (result.error === 'missing_entry') return fail(res, 400, 'No Entry scan recorded for this gate session. Scan the Entry QR first.');
    const student = await studentModel.findContactById(studentId);
    if (student) {
      sendGateNotification({
        parentEmail: student.parent_email, studentFirstName: student.first_name, studentLastName: student.last_name,
        type, date: today, time,
      }).catch((err) => console.error('Gate notify email error:', err));
    }
    return res.json({ success: true, type, time, date: today });
  } catch (err) { return serverError(res, 'Gate scan error', err); }
}

module.exports = { getQr, getStatus, openGate, closeGate, regenerateQr, listLogs, scanGate };

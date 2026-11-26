const crypto = require('crypto');
const gateModel = require('../models/gateModel');
const studentModel = require('../models/studentModel');
const { sendGateNotification } = require('../services/emailService');
const { phDate, phTime, toPHDate } = require('../utils/helpers');
const { fail, serverError } = require('../utils/response');

const COOLDOWN_MS = 30 * 1000; // blocks accidental double scans
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = ['entry', 'exit'];

const newCode = (type) => `GATE-${type.toUpperCase()}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

/* ---------- admin ---------- */

// GET /admin/gate/qr  -> { entry, exit } (created on first load)
async function getQr(req, res) {
  try {
    let codes = await gateModel.getQrCodes();
    for (const type of TYPES) {
      if (!codes[type]) await gateModel.createQrIfMissing(type, newCode(type));
    }
    codes = await gateModel.getQrCodes();
    return res.json({ success: true, entry: codes.entry, exit: codes.exit });
  } catch (err) {
    return serverError(res, 'Get gate QR error', err);
  }
}

// POST /admin/gate/qr/regenerate  { type }  -> old QR stops working immediately
async function regenerateQr(req, res) {
  const { type } = req.body || {};
  if (!TYPES.includes(type)) return fail(res, 400, 'Invalid QR type.');
  try {
    const code = newCode(type);
    await gateModel.setQrCode(type, code);
    return res.json({ success: true, type, code });
  } catch (err) {
    return serverError(res, 'Regenerate gate QR error', err);
  }
}

// GET /admin/gate/logs?date=YYYY-MM-DD
async function listLogs(req, res) {
  const date = req.query.date || phDate();
  if (!DATE_RE.test(date)) return fail(res, 400, 'Invalid date.');

  try {
    const rows = await gateModel.listByDate(date); // oldest first

    // "Inside" = students whose latest log of the day is an entry
    const lastType = new Map();
    rows.forEach((r) => lastType.set(r.student_id, r.type));
    const inside = [...lastType.values()].filter((t) => t === 'entry').length;

    return res.json({
      success: true,
      date,
      summary: {
        entries: rows.filter((r) => r.type === 'entry').length,
        exits: rows.filter((r) => r.type === 'exit').length,
        inside,
      },
      logs: rows.reverse(), // newest first for display
    });
  } catch (err) {
    return serverError(res, 'Gate logs error', err);
  }
}

/* ---------- student ---------- */

// POST /gate/scan  (student scans the Entry QR or the Exit QR)
async function scanGate(req, res) {
  const { code } = req.body || {};
  if (!code || !code.trim()) return fail(res, 400, 'Invalid QR code.');

  try {
    const qr = await gateModel.findQrByCode(code.trim().toUpperCase());
    if (!qr) return fail(res, 404, 'Gate QR not recognized. It may have been replaced.');

    const type = qr.type; // 'entry' or 'exit' is decided by WHICH QR was scanned
    const studentId = req.session.user.id;
    const today = phDate();
    const last = await gateModel.lastLog(studentId, today);

    if (last && Date.now() - toPHDate(today, last.scan_time).getTime() < COOLDOWN_MS) {
      return fail(res, 400, 'You just scanned. Please wait a moment before scanning again.');
    }

    if (type === 'entry' && last && last.type === 'entry') {
      return fail(res, 400, 'You are already marked as inside the school. Scan the Exit QR when you leave.');
    }
    if (type === 'exit' && (!last || last.type === 'exit')) {
      return fail(res, 400, 'No entry recorded for you today. Scan the Entry QR first.');
    }

    const time = phTime();
    await gateModel.insertLog({ studentId, type, date: today, time });

    const student = await studentModel.findContactById(studentId);
    if (student) {
      sendGateNotification({
        parentEmail: student.parent_email,
        studentFirstName: student.first_name,
        studentLastName: student.last_name,
        type,
        date: today,
        time,
      }).catch((err) => console.error('Gate notify email error:', err));
    }

    return res.json({ success: true, type, time, date: today });
  } catch (err) {
    return serverError(res, 'Gate scan error', err);
  }
}

module.exports = { getQr, regenerateQr, listLogs, scanGate };
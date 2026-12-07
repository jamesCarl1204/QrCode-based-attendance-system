const { pool, queryOne } = require('../config/db');


const createQrIfMissing = (type, code) =>
  pool.query('INSERT IGNORE INTO gate_qr (type, code) VALUES (?, ?)', [type, code]);

const setQrCode = (type, code) => pool.query('UPDATE gate_qr SET code = ? WHERE type = ?', [code, type]);

const findQrByCode = (code) => queryOne('SELECT type FROM gate_qr WHERE code = ?', [code]);

/* ---------- logs ---------- */
const lastLog = (studentId, date) =>
  queryOne(
    'SELECT type, scan_time FROM gate_logs WHERE student_id = ? AND scan_date = ? ORDER BY id DESC LIMIT 1',
    [studentId, date]
  );

const insertLog = ({ studentId, type, date, time }) =>
  pool.query(
    'INSERT INTO gate_logs (student_id, type, scan_date, scan_time) VALUES (?, ?, ?, ?)',
    [studentId, type, date, time]
  );

async function listByDate(date) {
  const [rows] = await pool.query(
    `SELECT gl.id, gl.student_id, gl.type, gl.scan_time,
            s.first_name, s.last_name, s.student_id_number
     FROM gate_logs gl JOIN students s ON s.id = gl.student_id
     WHERE gl.scan_date = ?
     ORDER BY gl.id ASC`,
    [date]
  );
  return rows;
}

async function getQrCodes() {
  const [rows] = await pool.query('SELECT type, code FROM gate_qr');
  const out = { entry: null, exit: null };
  rows.forEach((r) => { out[r.type] = r.code; });
  return out;
}

module.exports = { getQrCodes, createQrIfMissing, setQrCode, findQrByCode, lastLog, insertLog, listByDate };
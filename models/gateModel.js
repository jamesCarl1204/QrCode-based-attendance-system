const { pool, queryOne, withTransaction } = require('../config/db');

let gateTablesReady;

async function ensureGateTables() {
  if (!gateTablesReady) {
    gateTablesReady = (async () => {
      await pool.query(\`CREATE TABLE IF NOT EXISTS gate_control (
        id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
        session_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
        is_open TINYINT(1) NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB\`);
      await pool.query(\`CREATE TABLE IF NOT EXISTS gate_scan_events (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        session_id BIGINT UNSIGNED NOT NULL,
        student_id BIGINT UNSIGNED NOT NULL,
        type ENUM('entry', 'exit') NOT NULL,
        scan_date DATE NOT NULL,
        scan_time TIME NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_gate_session_student_type (session_id, student_id, type),
        KEY idx_gate_session_student (session_id, student_id)
      ) ENGINE=InnoDB\`);
      await pool.query('INSERT IGNORE INTO gate_control (id, session_id, is_open) VALUES (1, 0, 0)');
    })().catch((err) => { gateTablesReady = null; throw err; });
  }
  return gateTablesReady;
}

const createQrIfMissing = (type, code) =>
  pool.query('INSERT IGNORE INTO gate_qr (type, code) VALUES (?, ?)', [type, code]);
const setQrCode = (type, code) => pool.query('UPDATE gate_qr SET code = ? WHERE type = ?', [code, type]);
const findQrByCode = (code) => queryOne('SELECT type FROM gate_qr WHERE code = ?', [code]);

async function getGateState() {
  await ensureGateTables();
  const row = await queryOne('SELECT is_open, session_id, updated_at FROM gate_control WHERE id = 1');
  return { is_open: Boolean(row && row.is_open), session_id: Number(row ? row.session_id : 0), updated_at: row ? row.updated_at : null };
}

async function setGateOpen(open) {
  await ensureGateTables();
  return withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT is_open, session_id FROM gate_control WHERE id = 1 FOR UPDATE');
    const current = rows[0];
    let sessionId = Number(current.session_id);
    if (open && !current.is_open) sessionId += 1;
    await conn.query('UPDATE gate_control SET is_open = ?, session_id = ? WHERE id = 1', [open ? 1 : 0, sessionId]);
    return { is_open: Boolean(open), session_id: sessionId };
  });
}

async function recordScan({ studentId, type, date, time }) {
  await ensureGateTables();
  return withTransaction(async (conn) => {
    const [controls] = await conn.query('SELECT is_open, session_id FROM gate_control WHERE id = 1 FOR UPDATE');
    const control = controls[0];
    if (!control || !control.is_open) return { error: 'closed' };
    const sessionId = Number(control.session_id);
    const [existing] = await conn.query(
      'SELECT id FROM gate_scan_events WHERE session_id = ? AND student_id = ? AND type = ? LIMIT 1',
      [sessionId, studentId, type]
    );
    if (existing.length) return { error: 'already_scanned' };
    if (type === 'exit') {
      const [entries] = await conn.query(
        "SELECT id FROM gate_scan_events WHERE session_id = ? AND student_id = ? AND type = 'entry' LIMIT 1",
        [sessionId, studentId]
      );
      if (!entries.length) return { error: 'missing_entry' };
    }
    await conn.query(
      'INSERT INTO gate_scan_events (session_id, student_id, type, scan_date, scan_time) VALUES (?, ?, ?, ?, ?)',
      [sessionId, studentId, type, date, time]
    );
    await conn.query(
      'INSERT INTO gate_logs (student_id, type, scan_date, scan_time) VALUES (?, ?, ?, ?)',
      [studentId, type, date, time]
    );
    return { success: true, session_id: sessionId };
  });
}

async function listByDate(date) {
  const [rows] = await pool.query(
    \`SELECT gl.id, gl.student_id, gl.type, gl.scan_time,
            s.first_name, s.last_name, s.student_id_number
     FROM gate_logs gl JOIN students s ON s.id = gl.student_id
     WHERE gl.scan_date = ?
     ORDER BY gl.id ASC\`,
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

module.exports = { getQrCodes, createQrIfMissing, setQrCode, findQrByCode, getGateState, setGateOpen, recordScan, listByDate };

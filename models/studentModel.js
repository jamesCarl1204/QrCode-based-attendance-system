const { pool, queryOne, withTransaction } = require('../config/db');

const findForLogin = (email) =>
  queryOne('SELECT id, first_name, email, password, status FROM students WHERE email = ?', [email]);

const findIdByEmail = (email) => queryOne('SELECT id FROM students WHERE email = ?', [email]);

const findIdByStudentNumber = (num) =>
  queryOne('SELECT id FROM students WHERE student_id_number = ?', [num]);

const findIdByReferenceNo = (ref) =>
  queryOne('SELECT id FROM students WHERE reference_no = ?', [ref]);

const findContactById = (id) =>
  queryOne('SELECT first_name, last_name, parent_email FROM students WHERE id = ?', [id]);

const findById = (id) => queryOne('SELECT id FROM students WHERE id = ?', [id]);

async function create({ studentIdNumber, documentKey, documentMime, firstName, middleName, lastName, email, hashedPassword, parentEmail }) {
  const [result] = await pool.query(
    `INSERT INTO students (student_id_number, document_key, document_mime, first_name, middle_name, last_name, email, password, parent_email, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [studentIdNumber, documentKey, documentMime, firstName, middleName, lastName, email, hashedPassword, parentEmail]
  );
  return result.insertId;
}

const findDocumentById = (id) =>
  queryOne('SELECT document_key, document_mime FROM students WHERE id = ?', [id]);

const updatePasswordByEmail = (email, hashedPassword) =>
  pool.query('UPDATE students SET password = ? WHERE email = ?', [hashedPassword, email]);

const setStatus = (id, status) =>
  pool.query(
    "UPDATE students SET status = ?, approved_at = IF(? = 'approved', NOW(), NULL) WHERE id = ?",
    [status, status, id]
  );

async function listAll() {
  const [rows] = await pool.query(
    `SELECT id, student_id_number, reference_no, status, first_name, middle_name, last_name,
            email, parent_email, created_at,
            (document_key IS NOT NULL AND document_key <> '') AS has_document
     FROM students
     ORDER BY (status = 'pending') DESC, created_at DESC`
  );
  return rows;
}
async function count() {
  const row = await queryOne('SELECT COUNT(*) AS n FROM students');
  return row.n;
}

async function listContactEmails() {
  const [rows] = await pool.query("SELECT email, parent_email FROM students WHERE status = 'approved'");
  return rows;
}

const deleteCascade = (id) =>
  withTransaction(async (conn) => {
    await conn.query('DELETE FROM attendance_records WHERE student_id = ?', [id]);
    await conn.query('DELETE FROM class_students WHERE student_id = ?', [id]);
    await conn.query('DELETE FROM students WHERE id = ?', [id]);
    await conn.query('DELETE FROM gate_logs WHERE student_id = ?', [id]);
  });



module.exports = {
  findForLogin, findIdByEmail, findIdByStudentNumber, findIdByReferenceNo, findContactById, findById,
  create, updatePasswordByEmail, setStatus, listAll, count, deleteCascade, listContactEmails, findDocumentById
};

import { STUDENT_COLS, TEACHER_COLS } from './admin.constants.js';
import DataTable from '../../components/DataTable.jsx';

export default function AdminUserTables({ tab, studentRows, teachers, onViewStudent, onDeleteStudent, onStatusStudent, onViewTeacher, onDeleteTeacher }) {
  if (tab === 'students') {
    return (
      <DataTable
        columns={STUDENT_COLS}
        rows={studentRows}
        searchKeys={['name', 'studentIdNumber', 'email']}
        placeholder="Search by name, student ID, or email…"
        emptyText="No students found."
        description="Review student registrations, verify ID credentials, and manage QR gate access."
        noun="student"
        statusFilter
        onView={onViewStudent}
        onDelete={onDeleteStudent}
        onStatus={onStatusStudent}
      />
    );
  }

  if (tab === 'teachers') {
    return (
      <DataTable
        columns={TEACHER_COLS}
        rows={teachers}
        searchKeys={['name', 'teacherIdNumber', 'email']}
        placeholder="Search by name, teacher ID, or email…"
        emptyText="No teachers found."
        description="View teacher accounts and manage their access."
        noun="teacher"
        onView={onViewTeacher}
        onDelete={onDeleteTeacher}
      />
    );
  }

  return null;
}
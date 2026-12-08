import { useState } from 'react';
import { LINKS, TITLES } from './admin.constants.js';
import PortalLayout from '../../components/PortalLayout.jsx';
import ClassesGrid from './ClassesGrid.jsx';
import AdminClassDetailPage from './AdminClassDetailPage.jsx';
import CreateTeacher from './CreateTeacher.jsx';
import Announcements from './Announcements.jsx';
import Dashboard from './Dashboard.jsx';
import AdminUserTables from './AdminUserTables.jsx';
import AdminModals from './AdminModals.jsx';
import useAdminData from './useAdminData.js';
import GateMonitor from './GateMonitor.jsx';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function Admin() {
  const {
    students,
    teachers,
    classes,
    busy,
    loadStudents,
    loadTeachers,
    loadClasses,
    remove,
  } = useAdminData();

    const toast = useToast();
  const setStudentStatus = async (st, status) => {
    const d = await api(`/api/admin/students/${st.id}/status`, { method: 'PATCH', body: { status } });
    if (!d.success) { toast(d.generalError || 'Could not update student.', 'error'); return; }
    toast(`${st.name} ${status}.`);
    loadStudents();
  };

  const [tab, setTab] = useState('dashboard');
  const [viewStudent, setViewStudent] = useState(null);
  const [viewTeacher, setViewTeacher] = useState(null);
  const [delStudent, setDelStudent] = useState(null);
  const [delTeacher, setDelTeacher] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [delClass, setDelClass] = useState(null);

  if (detailId) {
    const selectedClass = classes.find((item) => item.id === detailId);
    if (selectedClass) {
      return <AdminClassDetailPage
        key={selectedClass.id}
        cls={selectedClass}
        onBack={() => setDetailId(null)}
        onDelete={(item) => { setDetailId(null); setDelClass(item); }}
      />;
    }
  }

  return (
    <>
      <PortalLayout role="admin" brand="Admin Portal" links={LINKS} active={tab} title={TITLES[tab]} onSelect={setTab}>
        {tab === 'dashboard' && <Dashboard goTo={setTab} />}

        {(tab === 'students' || tab === 'teachers') && (
          <AdminUserTables
            tab={tab}
            studentRows={students}
            teachers={teachers}
            onViewStudent={setViewStudent}
            onDeleteStudent={setDelStudent}
            onStatusStudent={setStudentStatus}
            onViewTeacher={setViewTeacher}
            onDeleteTeacher={setDelTeacher}
          />
        )}

        {tab === 'classes' && <ClassesGrid classes={classes} archived={false} onOpen={setDetailId} />}
        {tab === 'archivedClasses' && <ClassesGrid classes={classes} archived onOpen={setDetailId} />}
        {tab === 'announcements' && <Announcements />}
        {tab === 'createTeacher' && <CreateTeacher onCreated={loadTeachers} />}
        {tab === 'gate' && <GateMonitor />}
      </PortalLayout>

      <AdminModals
        viewStudent={viewStudent}
        viewTeacher={viewTeacher}
        delStudent={delStudent}
        delTeacher={delTeacher}
        delClass={delClass}
        busy={busy}
        onCloseStudent={() => setViewStudent(null)}
        onCloseTeacher={() => setViewTeacher(null)}
        onCancelDeleteStudent={() => setDelStudent(null)}
        onConfirmDeleteStudent={() => remove(`/api/admin/students/${delStudent.id}`, loadStudents, () => setDelStudent(null))}
        onCancelDeleteTeacher={() => setDelTeacher(null)}
        onConfirmDeleteTeacher={() => remove(`/api/admin/teachers/${delTeacher.id}`, async () => { await loadTeachers(); await loadClasses(); }, () => setDelTeacher(null))}
        onCancelDeleteClass={() => setDelClass(null)}
        onConfirmDeleteClass={() => remove(`/api/admin/classes/${delClass.id}`, loadClasses, () => setDelClass(null))}
        onStatusStudent={setStudentStatus}
     />
    </>
  );
}

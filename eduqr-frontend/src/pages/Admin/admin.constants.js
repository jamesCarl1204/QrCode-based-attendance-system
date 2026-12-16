export const LINKS = [
  { key: 'dashboard', icon: 'fa-chart-pie', label: 'Dashboard' },
  { key: 'students', icon: 'fa-user-graduate', label: 'Students' },
  { key: 'teachers', icon: 'fa-chalkboard-user', label: 'Teachers' },
  { key: 'classes', icon: 'fa-book-open', label: 'Classes' },
  { key: 'archivedClasses', icon: 'fa-box-archive', label: 'Archived Classes' },
  { key: 'createTeacher', icon: 'fa-user-plus', label: 'Create Teacher' },
  { key: 'announcements', icon: 'fa-bullhorn', label: 'Announcements' },
  { key: 'gate', icon: 'fa-door-open', label: 'Gate Monitoring' },

];
export const TITLES = { 
  dashboard: 'Dashboard',
  students: 'Students',
  teachers: 'Teachers',
  classes: 'Classes',
  archivedClasses: 'Archived Classes',
  createTeacher: 'Create Teacher',
  announcements: 'Announcements',
  gate: 'Gate Monitoring',
  
};

// type: 'person' = avatar + name + email, 'mono' = ID pill, 'status' = color-coded pill
export const STUDENT_COLS = [
  { key: 'name', label: 'Student', sortable: true, type: 'person' },
  { key: 'studentIdNumber', label: 'Student ID', sortable: true, type: 'mono' },
  { key: 'status', label: 'Status', sortable: true, type: 'status' },
];

export const TEACHER_COLS = [
  { key: 'name', label: 'Teacher', sortable: true, type: 'person' },
  { key: 'teacherIdNumber', label: 'Teacher ID', sortable: true, type: 'mono' },
];
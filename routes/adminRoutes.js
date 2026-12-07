const router = require('express').Router();
const admin = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');

const { announcementLimiter } = require('../middleware/rateLimiters');

router.use('/admin', requireAdmin);
router.post('/admin/announcements', announcementLimiter, admin.sendAnnouncement);
router.get('/admin/students/:id/document', admin.getStudentDocument);


router.get('/admin/students', admin.listStudents);
router.delete('/admin/students/:id', admin.deleteStudent);

router.get('/admin/teachers', admin.listTeachers);
router.post('/admin/teachers', admin.createTeacher);
router.delete('/admin/teachers/:id', admin.deleteTeacher);

router.get('/admin/classes', admin.listClasses);
router.get('/admin/classes/:id', admin.classDetail);
router.delete('/admin/classes/:id', admin.deleteClass);
router.patch('/admin/students/:id/status', admin.setStudentStatus);




module.exports = router;

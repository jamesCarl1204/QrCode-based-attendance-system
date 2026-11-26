const router = require('express').Router();
const gate = require('../controllers/gateController');
const { requireStudent, requireAdmin } = require('../middleware/auth');
const { gateScanLimiter } = require('../middleware/rateLimiters');

// requireStudent runs first so the limiter can key on the logged-in student
router.post('/gate/scan', requireStudent, gateScanLimiter, gate.scanGate);

router.get('/admin/gate/qr', requireAdmin, gate.getQr);
router.post('/admin/gate/qr/regenerate', requireAdmin, gate.regenerateQr);
router.get('/admin/gate/logs', requireAdmin, gate.listLogs);

module.exports = router;
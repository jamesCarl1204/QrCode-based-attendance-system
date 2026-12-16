const router = require('express').Router();
const gate = require('../controllers/gateController');
const { requireStudent, requireAdmin } = require('../middleware/auth');
const { gateScanLimiter } = require('../middleware/rateLimiters');

router.post('/gate/scan', requireStudent, gateScanLimiter, gate.scanGate);
router.get('/admin/gate/qr', requireAdmin, gate.getQr);
router.get('/admin/gate/status', requireAdmin, gate.getStatus);
router.post('/admin/gate/open', requireAdmin, gate.openGate);
router.post('/admin/gate/close', requireAdmin, gate.closeGate);
router.post('/admin/gate/qr/regenerate', requireAdmin, gate.regenerateQr);
router.get('/admin/gate/logs', requireAdmin, gate.listLogs);

module.exports = router;

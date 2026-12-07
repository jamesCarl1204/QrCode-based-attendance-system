const multer = require('multer');
const { fail } = require('../utils/response');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

module.exports = (field) => (req, res, next) =>
  upload.single(field)(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return fail(res, 400, 'File is too large (max 2 MB).');
    return fail(res, 400, 'Invalid file upload.');
  });
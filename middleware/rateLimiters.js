const rateLimit = require('express-rate-limit');

const make = (windowMs, max, generalError) =>
  rateLimit({
    windowMs, max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, generalError },
  });

// Gate scans are limited per logged-in student, not per IP:
// many students share the school Wi-Fi IP, so an IP limit would block the morning rush.
const gateScanLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `student-${req.session?.user?.id ?? 'anon'}`,
  message: { success: false, generalError: 'Too many scan attempts. Please slow down and try again.' },
});

module.exports = {
  loginLimiter: make(15 * 60 * 1000, 10, 'Too many attempts. Please try again later.'),
  registerLimiter: make(60 * 60 * 1000, 10, 'Too many registration attempts. Please try again later.'),
  scanLimiter: make(5 * 60 * 1000, 30, 'Too many scan attempts. Please slow down and try again.'),
  forgotPasswordLimiter: make(15 * 60 * 1000, 10, 'Too many attempts. Please try again later.'),
  announcementLimiter: make(10 * 60 * 1000, 5, 'Too many announcements sent. Please wait a few minutes.'),
  gateScanLimiter,
};
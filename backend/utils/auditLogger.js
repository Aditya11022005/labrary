const AuditLog = require('../models/AuditLog');

/**
 * Log administrative or security actions to database.
 */
const logAction = async (userId, action, description, req, details = null) => {
  try {
    let ipAddress = 'unknown';
    let userAgent = 'unknown';

    if (req) {
      ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip || 'unknown';
      userAgent = req.headers['user-agent'] || 'unknown';
    }

    await AuditLog.create({
      user: userId,
      action,
      description,
      ipAddress,
      userAgent,
      details,
    });
  } catch (error) {
    console.error(`Audit logging failed: ${error.message}`);
  }
};

module.exports = logAction;

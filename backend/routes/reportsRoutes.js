const express = require('express');
const {
  getReportSummary,
  getCirculationAnalytics,
  getExportReport,
} = require('../controllers/reportsController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', protect, authorize('librarian', 'staff'), getReportSummary);
router.get('/circulation-analytics', protect, authorize('librarian', 'staff'), getCirculationAnalytics);
router.get('/export/:type', protect, authorize('librarian', 'staff'), getExportReport);

module.exports = router;

const express = require('express');
const {
  getSettings,
  updateSettings,
  backupDatabase,
  restoreDatabase,
} = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../utils/upload');

const router = express.Router();

router.get('/', getSettings);
router.put('/', protect, authorize('librarian'), upload.single('logo'), updateSettings);
router.post('/backup', protect, authorize('librarian'), backupDatabase);
router.post('/restore', protect, authorize('librarian'), upload.single('backup'), restoreDatabase);

module.exports = router;

const express = require('express');
const {
  getMembers,
  getMember,
  createMember,
  updateMember,
  deleteMember,
  updateMemberStatus,
} = require('../controllers/memberController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('librarian', 'staff'), getMembers);
router.get('/:id', protect, getMember);
router.post('/', protect, authorize('librarian'), createMember);
router.put('/:id/status', protect, authorize('librarian', 'staff'), updateMemberStatus);
router.put('/:id', protect, updateMember);
router.delete('/:id', protect, authorize('librarian'), deleteMember);

module.exports = router;

const express = require('express');
const {
  getCirculations,
  issueBook,
  returnBook,
  renewBook,
  reserveBook,
  cancelReservation,
  payFine,
} = require('../controllers/circulationController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('librarian', 'staff'), getCirculations);
router.post('/issue', protect, authorize('librarian', 'staff'), issueBook);
router.post('/return', protect, authorize('librarian', 'staff'), returnBook);
router.post('/:id/renew', protect, renewBook);
router.post('/reserve', protect, reserveBook);
router.post('/reservations/:id/cancel', protect, cancelReservation);
router.post('/fines/:id/pay', protect, authorize('librarian', 'staff'), payFine);

module.exports = router;

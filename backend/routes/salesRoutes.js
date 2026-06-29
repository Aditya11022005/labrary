const express = require('express');
const {
  createSale,
  getSales,
  getSale,
  createQuote,
  getQuotes,
  getQuote,
  updateQuoteStatus,
  convertQuoteToSale
} = require('../controllers/salesController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Sales Invoice Operations
router.post('/', protect, authorize('librarian', 'staff'), createSale);
router.get('/', protect, getSales);
router.get('/:id', protect, getSale);

// Quotation Operations
router.post('/quotes/create', protect, authorize('librarian', 'staff'), createQuote);
router.get('/quotes/all', protect, getQuotes);
router.get('/quotes/:id', protect, getQuote);
router.put('/quotes/:id/status', protect, authorize('librarian', 'staff'), updateQuoteStatus);
router.post('/quotes/:id/convert', protect, authorize('librarian', 'staff'), convertQuoteToSale);

module.exports = router;

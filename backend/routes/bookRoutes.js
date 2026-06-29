const express = require('express');
const {
  getBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  updateCopyStatus,
  addBookCopies,
  getMetadataLists,
  bulkCreateBooks,
} = require('../controllers/bookController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../utils/upload');

const router = express.Router();

router.get('/', getBooks);
router.get('/metadata/lists', protect, authorize('librarian', 'staff'), getMetadataLists);
router.post('/bulk', protect, authorize('librarian', 'staff'), bulkCreateBooks);
router.get('/:id', getBook);

// Administrative book CRUD
router.post('/', protect, authorize('librarian', 'staff'), upload.array('images', 5), createBook);
router.put('/:id', protect, authorize('librarian', 'staff'), upload.array('images', 5), updateBook);
router.delete('/:id', protect, authorize('librarian'), deleteBook);

// Inventory copies management
router.post('/:id/copies', protect, authorize('librarian', 'staff'), addBookCopies);
router.put('/inventory/:copyId/status', protect, authorize('librarian', 'staff'), updateCopyStatus);

module.exports = router;

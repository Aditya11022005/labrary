const express = require('express');
const {
  getProcurements,
  createProcurement,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/procurementController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../utils/upload');

const router = express.Router();

// Procurement bills
router.get('/', protect, authorize('librarian', 'staff'), getProcurements);
router.post('/', protect, authorize('librarian'), upload.single('invoice'), createProcurement);

// Suppliers
router.get('/suppliers', protect, authorize('librarian', 'staff'), getSuppliers);
router.post('/suppliers', protect, authorize('librarian', 'staff'), createSupplier);
router.put('/suppliers/:id', protect, authorize('librarian', 'staff'), updateSupplier);
router.delete('/suppliers/:id', protect, authorize('librarian'), deleteSupplier);

module.exports = router;

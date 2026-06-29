const Procurement = require('../models/Procurement');
const Book = require('../models/Book');
const Inventory = require('../models/Inventory');
const Supplier = require('../models/Supplier');
const logAction = require('../utils/auditLogger');
const { uploadToCloudinary } = require('../utils/upload');

// Helper to update book stock counters based on actual inventory
const updateBookCounters = async (bookId) => {
  const items = await Inventory.find({ book: bookId });
  const total = items.length;
  const available = items.filter((i) => i.status === 'Available').length;
  const issued = items.filter((i) => i.status === 'Issued').length;
  const reserved = items.filter((i) => i.status === 'Reserved').length;
  const lost = items.filter((i) => i.status === 'Lost').length;
  const damaged = items.filter((i) => i.status === 'Damaged').length;
  const repair = items.filter((i) => i.status === 'Repair').length;
  const discarded = items.filter((i) => i.status === 'Discarded').length;

  await Book.findByIdAndUpdate(bookId, {
    quantity: total,
    availableCount: available,
    issuedCount: issued,
    reservedCount: reserved,
    lostCount: lost,
    damagedCount: damaged,
    repairCount: repair,
    discardedCount: discarded,
  });
};

// ================= SUPPLIER CONTROLLER =================

// @desc    Get all suppliers
// @route   GET /api/procurement/suppliers
// @access  Private (Librarian, Staff)
exports.getSuppliers = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find().sort('name');
    res.status(200).json({ success: true, data: suppliers });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a supplier
// @route   POST /api/procurement/suppliers
// @access  Private (Librarian, Staff)
exports.createSupplier = async (req, res, next) => {
  try {
    const { name, contactPerson, email, phone, address, gstNumber } = req.body;

    const supplier = await Supplier.create({
      name,
      contactPerson,
      email,
      phone,
      address,
      gstNumber,
    });

    await logAction(req.user._id, 'CREATE_SUPPLIER', `Created supplier: ${name}`, req);

    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

// @desc    Update supplier details
// @route   PUT /api/procurement/suppliers/:id
// @access  Private (Librarian, Staff)
exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    await logAction(req.user._id, 'UPDATE_SUPPLIER', `Updated supplier: ${supplier.name}`, req);

    res.status(200).json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a supplier
// @route   DELETE /api/procurement/suppliers/:id
// @access  Private (Librarian)
exports.deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    // Check if supplier has any associated purchases
    const purchasesCount = await Procurement.countDocuments({ supplier: supplier._id });
    if (purchasesCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete supplier with associated purchase invoices',
      });
    }

    await supplier.deleteOne();

    await logAction(req.user._id, 'DELETE_SUPPLIER', `Deleted supplier: ${supplier.name}`, req);

    res.status(200).json({ success: true, message: 'Supplier deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// ================= PROCUREMENT / PURCHASE CONTROLLER =================

// @desc    Get all procurement records
// @route   GET /api/procurement
// @access  Private (Librarian, Staff)
exports.getProcurements = async (req, res, next) => {
  try {
    const procurements = await Procurement.find()
      .populate('supplier')
      .populate('items.book')
      .sort('-purchaseDate');

    res.status(200).json({ success: true, data: procurements });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a procurement / purchase entry
// @route   POST /api/procurement
// @access  Private (Librarian)
exports.createProcurement = async (req, res, next) => {
  try {
    const {
      invoiceNumber,
      supplierId,
      purchaseDate,
      items, // JSON string or array of { bookId, quantity, unitPrice }
      gst = 0,
      discount = 0,
      paymentStatus = 'Pending',
      remarks,
    } = req.body;

    // Check if invoice number exists
    const exists = await Procurement.findOne({ invoiceNumber });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Invoice number already registered' });
    }

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    const parsedItems = typeof items === 'string' ? JSON.parse(items) : items;

    if (!parsedItems || parsedItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Please add at least one item' });
    }

    // Handle invoice upload if any
    let invoiceUrl = '';
    if (req.file) {
      invoiceUrl = await uploadToCloudinary(req.file.path);
    }

    let subTotal = 0;
    const procurementItems = [];

    // 1. Process items and verify books
    for (const item of parsedItems) {
      const book = await Book.findById(item.bookId);
      if (!book) {
        return res.status(404).json({ success: false, message: `Book not found for ID: ${item.bookId}` });
      }

      const itemQty = Number(item.quantity);
      const itemPrice = Number(item.unitPrice);
      const itemTotal = itemQty * itemPrice;
      subTotal += itemTotal;

      procurementItems.push({
        book: book._id,
        quantity: itemQty,
        unitPrice: itemPrice,
        total: itemTotal,
      });
    }

    // Calculate final total (apply discount and GST)
    // For example: subTotal - discount + GST
    const discountAmt = (subTotal * Number(discount)) / 100;
    const gstAmt = ((subTotal - discountAmt) * Number(gst)) / 100;
    const totalAmount = subTotal - discountAmt + gstAmt;

    // 2. Create the Procurement entry
    const procurement = await Procurement.create({
      invoiceNumber,
      supplier: supplier._id,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
      items: procurementItems,
      gst,
      discount,
      invoiceUpload: invoiceUrl,
      totalAmount,
      paymentStatus,
      remarks,
    });

    // 3. Increment book quantities and create inventory copies
    for (const item of parsedItems) {
      const book = await Book.findById(item.bookId);
      const currentCopiesCount = await Inventory.countDocuments({ book: book._id });

      const itemQty = Number(item.quantity);
      for (let i = 1; i <= itemQty; i++) {
        const accessionNumber = `ACC-${book.bookCode}-${String(currentCopiesCount + i).padStart(3, '0')}`;
        await Inventory.create({
          book: book._id,
          accessionNumber,
          status: 'Available',
        });
      }

      // Update counters on Book
      await updateBookCounters(book._id);
    }

    await logAction(
      req.user._id,
      'CREATE_PROCUREMENT',
      `Registered purchase invoice ${invoiceNumber} from supplier ${supplier.name} for amount ₹${totalAmount}`,
      req
    );

    res.status(201).json({
      success: true,
      data: procurement,
    });
  } catch (error) {
    next(error);
  }
};

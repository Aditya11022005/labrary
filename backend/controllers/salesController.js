const Sale = require('../models/Sale');
const Quote = require('../models/Quote');
const Book = require('../models/Book');
const Inventory = require('../models/Inventory');

// Helper to generate Invoice Number (e.g., INV-YYYYMMDD-XXXX)
const generateInvoiceNumber = async () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = await Sale.countDocuments();
  const index = (count + 1).toString().padStart(4, '0');
  return `INV-${dateStr}-${index}`;
};

// Helper to generate Quote Number (e.g., QT-YYYYMMDD-XXXX)
const generateQuoteNumber = async () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = await Quote.countDocuments();
  const index = (count + 1).toString().padStart(4, '0');
  return `QT-${dateStr}-${index}`;
};

// ================= SALE / INVOICE CONTROLLERS =================

// @desc    Create a new Sale / Invoice
// @route   POST /api/sales
// @access  Private (Librarian, Staff)
exports.createSale = async (req, res, next) => {
  try {
    const { clientType, member, walkInClient, items, discount, tax, paymentMethod, paymentStatus, status, remarks } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Please add at least one item' });
    }

    // Calculate subtotal and total
    let subtotal = 0;
    const processedItems = items.map(item => {
      const itemTotal = Number(item.price) * Number(item.quantity);
      subtotal += itemTotal;
      return {
        book: item.book || null,
        title: item.title,
        price: Number(item.price),
        quantity: Number(item.quantity),
        total: itemTotal
      };
    });

    const discAmt = Number(discount) || 0;
    const taxAmt = Number(tax) || 0;
    const totalAmount = subtotal - discAmt + taxAmt;

    const invoiceNumber = await generateInvoiceNumber();

    const sale = await Sale.create({
      invoiceNumber,
      clientType,
      member: clientType === 'Member' ? member : null,
      walkInClient: clientType === 'Walk-in' ? walkInClient : null,
      items: processedItems,
      subtotal,
      discount: discAmt,
      tax: taxAmt,
      totalAmount,
      paymentMethod,
      paymentStatus,
      status,
      remarks
    });

    // If sale is Completed, decrement stock in Book and mark copies
    if (status === 'Completed') {
      for (const item of processedItems) {
        if (item.book) {
          // Decrement book catalog quantity
          await Book.findByIdAndUpdate(item.book, {
            $inc: { quantity: -item.quantity }
          });

          // Update individual physical copies in inventory
          const copies = await Inventory.find({ book: item.book, status: 'Available' }).limit(item.quantity);
          for (const copy of copies) {
            copy.status = 'Discarded'; // Mark as discarded/sold
            await copy.save();
          }
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Sale/Invoice registered successfully',
      data: sale
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all Sales
// @route   GET /api/sales
// @access  Private (Librarian, Staff, Member)
exports.getSales = async (req, res, next) => {
  try {
    let query = {};
    
    // Non-admin can only see their own sales
    if (req.user.role === 'member') {
      query = { member: req.user._id, clientType: 'Member' };
    }

    const sales = await Sale.find(query)
      .populate('member', 'name email membershipId')
      .populate('items.book', 'title bookCode isbn')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      data: sales
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single Sale by ID
// @route   GET /api/sales/:id
// @access  Private (Librarian, Staff, Member)
exports.getSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('member', 'name email membershipId phone address')
      .populate('items.book', 'title bookCode isbn authors publishers');

    if (!sale) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    // Access protection
    if (req.user.role === 'member' && (!sale.member || sale.member._id.toString() !== req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.status(200).json({
      success: true,
      data: sale
    });
  } catch (error) {
    next(error);
  }
};

// ================= QUOTATION CONTROLLERS =================

// @desc    Create a new Quotation
// @route   POST /api/quotes
// @access  Private (Librarian, Staff)
exports.createQuote = async (req, res, next) => {
  try {
    const { clientType, member, walkInClient, items, discount, validUntil, remarks } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Please add at least one item' });
    }

    let subtotal = 0;
    const processedItems = items.map(item => {
      const itemTotal = Number(item.proposedPrice) * Number(item.quantity);
      subtotal += itemTotal;
      return {
        book: item.book || null,
        title: item.title,
        proposedPrice: Number(item.proposedPrice),
        quantity: Number(item.quantity),
        total: itemTotal
      };
    });

    const discAmt = Number(discount) || 0;
    const totalAmount = subtotal - discAmt;

    const quoteNumber = await generateQuoteNumber();

    const quote = await Quote.create({
      quoteNumber,
      clientType,
      member: clientType === 'Member' ? member : null,
      walkInClient: clientType === 'Walk-in' ? walkInClient : null,
      items: processedItems,
      subtotal,
      discount: discAmt,
      totalAmount,
      validUntil: validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days default
      status: 'Draft',
      remarks
    });

    res.status(201).json({
      success: true,
      message: 'Quotation generated successfully',
      data: quote
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all Quotes
// @route   GET /api/quotes
// @access  Private (Librarian, Staff, Member)
exports.getQuotes = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'member') {
      query = { member: req.user._id, clientType: 'Member' };
    }

    const quotes = await Quote.find(query)
      .populate('member', 'name email membershipId')
      .populate('items.book', 'title bookCode isbn')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      data: quotes
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single Quote by ID
// @route   GET /api/quotes/:id
// @access  Private (Librarian, Staff, Member)
exports.getQuote = async (req, res, next) => {
  try {
    const quote = await Quote.findById(req.params.id)
      .populate('member', 'name email membershipId phone address')
      .populate('items.book', 'title bookCode isbn');

    if (!quote) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (req.user.role === 'member' && (!quote.member || quote.member._id.toString() !== req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.status(200).json({
      success: true,
      data: quote
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Quote Status
// @route   PUT /api/quotes/:id/status
// @access  Private (Librarian, Staff)
exports.updateQuoteStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const quote = await Quote.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!quote) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }
    res.status(200).json({
      success: true,
      message: `Quotation updated to ${status}`,
      data: quote
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Convert Quote to completed Sale
// @route   POST /api/quotes/:id/convert
// @access  Private (Librarian, Staff)
exports.convertQuoteToSale = async (req, res, next) => {
  try {
    const quote = await Quote.findById(req.params.id);
    if (!quote) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (quote.status === 'Accepted' && await Sale.findOne({ remarks: `Converted from Quote ${quote.quoteNumber}` })) {
      return res.status(400).json({ success: false, message: 'Quotation already converted to invoice' });
    }

    // Map items to sales items
    const saleItems = quote.items.map(item => ({
      book: item.book,
      title: item.title,
      price: item.proposedPrice,
      quantity: item.quantity,
      total: item.total
    }));

    const invoiceNumber = await generateInvoiceNumber();

    const sale = await Sale.create({
      invoiceNumber,
      clientType: quote.clientType,
      member: quote.member,
      walkInClient: quote.walkInClient,
      items: saleItems,
      subtotal: quote.subtotal,
      discount: quote.discount,
      tax: 0,
      totalAmount: quote.totalAmount,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      status: 'Completed',
      remarks: `Converted from Quote ${quote.quoteNumber}`
    });

    // Update Quote status
    quote.status = 'Accepted';
    await quote.save();

    // Decrement stock in Book and mark copies
    for (const item of saleItems) {
      if (item.book) {
        await Book.findByIdAndUpdate(item.book, {
          $inc: { quantity: -item.quantity }
        });
        const copies = await Inventory.find({ book: item.book, status: 'Available' }).limit(item.quantity);
        for (const copy of copies) {
          copy.status = 'Discarded';
          await copy.save();
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Quotation successfully converted to Sale Invoice!',
      data: sale
    });
  } catch (error) {
    next(error);
  }
};

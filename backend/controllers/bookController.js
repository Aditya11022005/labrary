const Book = require('../models/Book');
const Inventory = require('../models/Inventory');
const InventoryHistory = require('../models/InventoryHistory');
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

// @desc    Get all books with filter, search, pagination, and sorting
// @route   GET /api/books
// @access  Public
exports.getBooks = async (req, res, next) => {
  try {
    const { search, category, author, publisher, language, sort, page = 1, limit = 10 } = req.query;

    const query = {};

    // Search filter
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { isbn: { $regex: search, $options: 'i' } },
        { bookCode: { $regex: search, $options: 'i' } },
        { authors: { $elemMatch: { $regex: search, $options: 'i' } } },
        { keywords: { $elemMatch: { $regex: search, $options: 'i' } } },
      ];
    }

    // Direct filters
    if (category) query.categories = category;
    if (author) query.authors = author;
    if (publisher) query.publishers = publisher;
    if (language) query.language = language;

    // Sorting
    let sortBy = '-createdAt';
    if (sort) {
      if (sort === 'title_asc') sortBy = 'title';
      if (sort === 'title_desc') sortBy = '-title';
      if (sort === 'newest') sortBy = '-createdAt';
      if (sort === 'oldest') sortBy = 'createdAt';
    }

    const skip = (page - 1) * limit;

    const books = await Book.find(query)
      .sort(sortBy)
      .skip(skip)
      .limit(Number(limit));

    const total = await Book.countDocuments(query);

    res.status(200).json({
      success: true,
      count: books.length,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      totalBooks: total,
      data: books,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single book details with copies
// @route   GET /api/books/:id
// @access  Public
exports.getBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const copies = await Inventory.find({ book: book._id });

    res.status(200).json({
      success: true,
      data: book,
      copies,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new book with initial inventory copies
// @route   POST /api/books
// @access  Private (Librarian, Staff)
exports.createBook = async (req, res, next) => {
  try {
    const {
      title,
      isbn,
      bookCode,
      categories,
      authors,
      publishers,
      language,
      edition,
      volume,
      keywords,
      bookSource,
      location,
      quantity,
    } = req.body;

    // Validate if book code or isbn exists
    let existingBook = await Book.findOne({ $or: [{ isbn }, { bookCode }] });
    if (existingBook) {
      return res.status(400).json({ success: false, message: 'ISBN or Book Code already exists' });
    }

    // Process images if uploaded (passed in req.files from multer)
    const imageUrls = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const url = await uploadToCloudinary(file.path);
        imageUrls.push(url);
      }
    }

    // Generate barcodes and QR codes values
    const barcodeVal = isbn;
    const qrCodeVal = `BK-${bookCode}`;

    const book = await Book.create({
      title,
      isbn,
      bookCode,
      barcode: barcodeVal,
      qrCode: qrCodeVal,
      categories: typeof categories === 'string' ? categories.split(',').map((c) => c.trim()) : categories,
      authors: typeof authors === 'string' ? authors.split(',').map((a) => a.trim()) : authors,
      publishers: typeof publishers === 'string' ? publishers.split(',').map((p) => p.trim()) : publishers,
      language,
      edition,
      volume,
      keywords: typeof keywords === 'string' ? keywords.split(',').map((k) => k.trim()) : keywords || [],
      bookSource,
      location: typeof location === 'string' ? JSON.parse(location) : location,
      images: imageUrls,
      quantity: 0, // Will be set by inventory creation
    });

    // Create physical copies in inventory
    const initialQty = Number(quantity) || 1;
    for (let i = 1; i <= initialQty; i++) {
      const accessionNumber = `ACC-${book.bookCode}-${String(i).padStart(3, '0')}`;
      await Inventory.create({
        book: book._id,
        accessionNumber,
        status: 'Available',
      });
    }

    // Recalculate book stock
    await updateBookCounters(book._id);

    // Refresh book object
    const finalBook = await Book.findById(book._id);

    await logAction(req.user._id, 'CREATE_BOOK', `Created book: ${title} (${bookCode})`, req);

    res.status(201).json({
      success: true,
      data: finalBook,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update book details
// @route   PUT /api/books/:id
// @access  Private (Librarian, Staff)
exports.updateBook = async (req, res, next) => {
  try {
    const {
      title,
      isbn,
      bookCode,
      categories,
      authors,
      publishers,
      language,
      edition,
      volume,
      keywords,
      bookSource,
      location,
    } = req.body;

    let book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check unique constraints if changed
    if (isbn && isbn !== book.isbn) {
      const exists = await Book.findOne({ isbn });
      if (exists) return res.status(400).json({ success: false, message: 'ISBN already exists' });
    }
    if (bookCode && bookCode !== book.bookCode) {
      const exists = await Book.findOne({ bookCode });
      if (exists) return res.status(400).json({ success: false, message: 'Book Code already exists' });
    }

    // Handle image additions if any
    const imageUrls = [...book.images];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const url = await uploadToCloudinary(file.path);
        imageUrls.push(url);
      }
    }

    const updateData = {
      title: title || book.title,
      isbn: isbn || book.isbn,
      bookCode: bookCode || book.bookCode,
      categories: categories
        ? typeof categories === 'string'
          ? categories.split(',').map((c) => c.trim())
          : categories
        : book.categories,
      authors: authors
        ? typeof authors === 'string'
          ? authors.split(',').map((a) => a.trim())
          : authors
        : book.authors,
      publishers: publishers
        ? typeof publishers === 'string'
          ? publishers.split(',').map((p) => p.trim())
          : publishers
        : book.publishers,
      language: language || book.language,
      edition: edition || book.edition,
      volume: volume || book.volume,
      keywords: keywords
        ? typeof keywords === 'string'
          ? keywords.split(',').map((k) => k.trim())
          : keywords
        : book.keywords,
      bookSource: bookSource || book.bookSource,
      location: location
        ? typeof location === 'string'
          ? JSON.parse(location)
          : location
        : book.location,
      images: imageUrls,
    };

    book = await Book.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    await logAction(req.user._id, 'UPDATE_BOOK', `Updated book: ${book.title}`, req);

    res.status(200).json({
      success: true,
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a book and its inventory
// @route   DELETE /api/books/:id
// @access  Private (Librarian)
exports.deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check if any copy is issued or reserved
    const activeCirculationsCount = await Inventory.countDocuments({
      book: book._id,
      status: { $in: ['Issued', 'Reserved'] },
    });

    if (activeCirculationsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete book because some copies are currently issued or reserved',
      });
    }

    // Delete inventory and history
    await Inventory.deleteMany({ book: book._id });
    await InventoryHistory.deleteMany({ book: book._id });
    await book.deleteOne();

    await logAction(req.user._id, 'DELETE_BOOK', `Deleted book: ${book.title}`, req);

    res.status(200).json({
      success: true,
      message: 'Book and its copies deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update single copy status (damaged, lost, repair, etc.)
// @route   PUT /api/books/inventory/:copyId/status
// @access  Private (Librarian, Staff)
exports.updateCopyStatus = async (req, res, next) => {
  try {
    const { status, remarks } = req.body;
    const { copyId } = req.params;

    const copy = await Inventory.findById(copyId);
    if (!copy) {
      return res.status(404).json({ success: false, message: 'Inventory copy not found' });
    }

    const fromStatus = copy.status;
    copy.status = status;
    copy.remarks = remarks || copy.remarks;
    await copy.save();

    // Log in history
    await InventoryHistory.create({
      inventory: copy._id,
      book: copy.book,
      fromStatus,
      toStatus: status,
      changedBy: req.user._id,
      remarks: remarks || `Status changed from ${fromStatus} to ${status}`,
    });

    // Recalculate book stock
    await updateBookCounters(copy.book);

    await logAction(
      req.user._id,
      'UPDATE_COPY_STATUS',
      `Changed copy ${copy.accessionNumber} status to ${status}`,
      req
    );

    res.status(200).json({
      success: true,
      message: `Inventory copy status updated to ${status}`,
      data: copy,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add individual copies to an existing book
// @route   POST /api/books/:id/copies
// @access  Private (Librarian, Staff)
exports.addBookCopies = async (req, res, next) => {
  try {
    const { count } = req.body;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const addCount = Number(count) || 1;

    // Find current number of copies to generate accession numbers correctly
    const currentCopiesCount = await Inventory.countDocuments({ book: book._id });

    for (let i = 1; i <= addCount; i++) {
      const accessionNumber = `ACC-${book.bookCode}-${String(currentCopiesCount + i).padStart(3, '0')}`;
      await Inventory.create({
        book: book._id,
        accessionNumber,
        status: 'Available',
      });
    }

    // Update counters
    await updateBookCounters(book._id);

    await logAction(
      req.user._id,
      'ADD_BOOK_COPIES',
      `Added ${addCount} copies to book: ${book.title}`,
      req
    );

    const copies = await Inventory.find({ book: book._id });

    res.status(200).json({
      success: true,
      message: `Successfully added ${addCount} copies`,
      copies,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get autocomplete list for categories, authors, publishers, languages
// @route   GET /api/books/metadata/lists
// @access  Private (Librarian, Staff)
exports.getMetadataLists = async (req, res, next) => {
  try {
    const categories = await Book.distinct('categories');
    const authors = await Book.distinct('authors');
    const publishers = await Book.distinct('publishers');
    const languages = await Book.distinct('language');

    res.status(200).json({
      success: true,
      data: {
        categories,
        authors,
        publishers,
        languages,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk create books from list
// @route   POST /api/books/bulk
// @access  Private (Librarian, Staff)
exports.bulkCreateBooks = async (req, res, next) => {
  try {
    const { books } = req.body;
    if (!books || !Array.isArray(books) || books.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid or empty books list' });
    }

    const createdBooks = [];
    const errors = [];

    for (let index = 0; index < books.length; index++) {
      const b = books[index];
      const {
        title,
        isbn,
        bookCode,
        categories,
        authors,
        publishers,
        language = 'English',
        edition = '1st',
        volume = '1',
        keywords = '',
        bookSource = 'Purchased',
        floor = '',
        section = '',
        rack = '',
        shelf = '',
        quantity = 1,
      } = b;

      if (!title || !isbn || !bookCode) {
        errors.push(`Row ${index + 1}: Title, ISBN, and Book Code are required`);
        continue;
      }

      // Check if bookCode or ISBN exists
      let existingBook = await Book.findOne({ $or: [{ isbn }, { bookCode }] });
      if (existingBook) {
        errors.push(`Row ${index + 1} (${title}): ISBN "${isbn}" or Book Code "${bookCode}" already exists`);
        continue;
      }

      const newBook = await Book.create({
        title,
        isbn,
        bookCode,
        barcode: isbn,
        qrCode: `BK-${bookCode}`,
        categories: typeof categories === 'string' ? categories.split(',').map((c) => c.trim()) : (categories || []),
        authors: typeof authors === 'string' ? authors.split(',').map((a) => a.trim()) : (authors || []),
        publishers: typeof publishers === 'string' ? publishers.split(',').map((p) => p.trim()) : (publishers || []),
        language,
        edition,
        volume,
        keywords: typeof keywords === 'string' ? keywords.split(',').map((k) => k.trim()) : (keywords || []),
        bookSource,
        location: { floor, section, rack, shelf },
        images: [],
        quantity: 0,
      });

      const initialQty = Number(quantity) || 1;
      for (let i = 1; i <= initialQty; i++) {
        const accessionNumber = `ACC-${newBook.bookCode}-${String(i).padStart(3, '0')}`;
        await Inventory.create({
          book: newBook._id,
          accessionNumber,
          status: 'Available',
        });
      }

      await updateBookCounters(newBook._id);
      createdBooks.push(newBook);
    }

    await logAction(req.user._id, 'BULK_CREATE_BOOKS', `Registered ${createdBooks.length} books in bulk`, req);

    res.status(201).json({
      success: true,
      createdCount: createdBooks.length,
      errors,
      data: createdBooks,
    });
  } catch (error) {
    next(error);
  }
};


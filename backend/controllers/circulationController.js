const Circulation = require('../models/Circulation');
const User = require('../models/User');
const Book = require('../models/Book');
const Inventory = require('../models/Inventory');
const Fine = require('../models/Fine');
const Settings = require('../models/Settings');
const sendEmail = require('../utils/nodemailer');
const logAction = require('../utils/auditLogger');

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

// @desc    Issue a book to a member
// @route   POST /api/circulation/issue
// @access  Private (Librarian, Staff)
exports.issueBook = async (req, res, next) => {
  try {
    const { membershipId, accessionNumber, customDueDate } = req.body;

    // 1. Verify Member
    const member = await User.findOne({ membershipId, role: 'member' });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    if (member.status !== 'active') {
      return res.status(400).json({ success: false, message: `Member is not active (Status: ${member.status})` });
    }

    if (member.expiryDate && new Date(member.expiryDate) < new Date()) {
      return res.status(400).json({ success: false, message: 'Membership has expired' });
    }

    // Check dynamic settings for limits
    let settings = await Settings.findOne();
    if (!settings) {
      settings = { maxBorrowBooks: 5, borrowLimitDays: 14 };
    }

    // Check active borrows count
    const activeBorrowsCount = await Circulation.countDocuments({
      member: member._id,
      status: { $in: ['Issued', 'Overdue'] },
    });

    if (activeBorrowsCount >= (member.borrowLimit || settings.maxBorrowBooks)) {
      return res.status(400).json({
        success: false,
        message: `Member has reached their borrow limit of ${member.borrowLimit || settings.maxBorrowBooks} books`,
      });
    }

    // Check unpaid fines
    const unpaidFinesCount = await Fine.countDocuments({
      member: member._id,
      status: 'Unpaid',
    });

    if (unpaidFinesCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Member has outstanding unpaid fines. Please clear fines before borrowing.',
      });
    }

    // 2. Verify Book Copy
    const copy = await Inventory.findOne({ accessionNumber }).populate('book');
    if (!copy) {
      return res.status(404).json({ success: false, message: 'Book copy not found' });
    }

    if (copy.status !== 'Available') {
      return res.status(400).json({ success: false, message: `Book copy is not available (Status: ${copy.status})` });
    }

    // 3. Issue Book
    const issueDate = new Date();
    let dueDate = new Date();
    if (customDueDate) {
      dueDate = new Date(customDueDate);
      if (isNaN(dueDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid custom due date format' });
      }
      dueDate.setHours(23, 59, 59, 999);
    } else {
      dueDate.setDate(issueDate.getDate() + settings.borrowLimitDays);
      dueDate.setHours(23, 59, 59, 999);
    }

    const receiptId = `REC-IS-${Date.now()}`;

    const circulation = await Circulation.create({
      member: member._id,
      book: copy.book._id,
      inventory: copy._id,
      type: 'Issue',
      issueDate,
      dueDate,
      status: 'Issued',
      issuedBy: req.user._id,
      receiptId,
    });

    // Update copy status
    copy.status = 'Issued';
    await copy.save();

    // Recalculate book counters
    await updateBookCounters(copy.book._id);

    // Send email
    const emailHtml = `
      <h1>Book Issued Confirmation</h1>
      <p>Hello ${member.name},</p>
      <p>The following book has been issued to you:</p>
      <ul>
        <li><strong>Title:</strong> ${copy.book.title}</li>
        <li><strong>Accession Number:</strong> ${copy.accessionNumber}</li>
        <li><strong>Issue Date:</strong> ${issueDate.toDateString()}</li>
        <li><strong>Due Date:</strong> ${dueDate.toDateString()}</li>
      </ul>
      <p>Please return the book on or before the due date to avoid overdue fines.</p>
      <p>Receipt ID: <strong>${receiptId}</strong></p>
    `;
    await sendEmail({
      to: member.email,
      subject: `Book Issued - ${copy.book.title}`,
      html: emailHtml,
    });

    await logAction(
      req.user._id,
      'ISSUE_BOOK',
      `Issued book "${copy.book.title}" (Copy: ${copy.accessionNumber}) to member ${member.name}`,
      req
    );

    res.status(200).json({
      success: true,
      message: 'Book issued successfully',
      data: circulation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Return an issued book
// @route   POST /api/circulation/return
// @access  Private (Librarian, Staff)
exports.returnBook = async (req, res, next) => {
  try {
    const { accessionNumber, condition = 'Available', remarks } = req.body;

    // Find the book copy
    const copy = await Inventory.findOne({ accessionNumber }).populate('book');
    if (!copy) {
      return res.status(404).json({ success: false, message: 'Book copy not found' });
    }

    // Find the active circulation record
    const circulation = await Circulation.findOne({
      inventory: copy._id,
      status: { $in: ['Issued', 'Overdue'] },
    }).populate('member');

    if (!circulation) {
      return res.status(400).json({ success: false, message: 'No active checkout record found for this book copy' });
    }

    const member = circulation.member;
    const returnDate = new Date();

    // Fetch library settings for fine calculation
    let settings = await Settings.findOne();
    if (!settings) {
      settings = { finePerDay: 5, gracePeriodDays: 0 };
    }

    // Calculate fine if overdue
    let fineAmount = 0;
    const diffTime = returnDate.getTime() - new Date(circulation.dueDate).getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > settings.gracePeriodDays) {
      fineAmount = diffDays * settings.finePerDay;
    }

    circulation.returnDate = returnDate;
    circulation.returnedBy = req.user._id;
    circulation.status = 'Returned';

    if (fineAmount > 0) {
      circulation.fineAmount = fineAmount;
      circulation.finePaid = false;

      // Create a Fine entry
      await Fine.create({
        member: member._id,
        circulation: circulation._id,
        amount: fineAmount,
        reason: 'Overdue',
        status: 'Unpaid',
      });
    }

    await circulation.save();

    // Update copy status (it could be Available, Damaged, Lost, Repair, Discarded)
    copy.status = condition;
    if (remarks) copy.remarks = remarks;
    await copy.save();

    // Update book stock counters
    await updateBookCounters(copy.book._id);

    // If condition is Lost or Damaged, and no fine was calculated, librarian can create manual fines later.
    if ((condition === 'Lost' || condition === 'Damaged') && fineAmount === 0) {
      // Create automatic fine for damage/loss (optional rule, let's log it)
      const penaltyAmount = condition === 'Lost' ? 500 : 150;
      await Fine.create({
        member: member._id,
        circulation: circulation._id,
        amount: penaltyAmount,
        reason: condition,
        status: 'Unpaid',
        remarks: `Penalty for ${condition} book copy`,
      });
      circulation.fineAmount = penaltyAmount;
      await circulation.save();
    }

    // Send email
    const returnHtml = `
      <h1>Book Return Confirmation</h1>
      <p>Hello ${member.name},</p>
      <p>The following book has been successfully returned:</p>
      <ul>
        <li><strong>Title:</strong> ${copy.book.title}</li>
        <li><strong>Accession Number:</strong> ${copy.accessionNumber}</li>
        <li><strong>Return Date:</strong> ${returnDate.toDateString()}</li>
        <li><strong>Status:</strong> Returned in ${condition} condition</li>
        ${fineAmount > 0 ? `<li style="color:red;"><strong>Overdue Fine:</strong> ₹${fineAmount} (Unpaid)</li>` : ''}
      </ul>
      <p>Thank you for using the library services.</p>
    `;

    await sendEmail({
      to: member.email,
      subject: `Book Returned - ${copy.book.title}`,
      html: returnHtml,
    });

    await logAction(
      req.user._id,
      'RETURN_BOOK',
      `Returned book "${copy.book.title}" (Copy: ${copy.accessionNumber}) from member ${member.name}. Status set to ${condition}`,
      req
    );

    res.status(200).json({
      success: true,
      message: 'Book returned successfully',
      data: circulation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Renew a book
// @route   POST /api/circulation/:id/renew
// @access  Private (Librarian, Staff, Member)
exports.renewBook = async (req, res, next) => {
  try {
    const circulation = await Circulation.findById(req.params.id)
      .populate('member')
      .populate('book')
      .populate('inventory');

    if (!circulation) {
      return res.status(404).json({ success: false, message: 'Checkout record not found' });
    }

    if (circulation.status !== 'Issued' && circulation.status !== 'Overdue') {
      return res.status(400).json({ success: false, message: 'Book is not in issued status' });
    }

    // If request user is member, they can only renew their own checkout
    if (req.user.role === 'member' && req.user.id !== circulation.member._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to renew other checkouts' });
    }

    // Check if there are reservations for this book
    const reservationsCount = await Circulation.countDocuments({
      book: circulation.book._id,
      status: 'Reserved',
    });

    if (reservationsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'This book has active reservations and cannot be renewed. Please return it.',
      });
    }

    // Check settings
    let settings = await Settings.findOne();
    if (!settings) {
      settings = { borrowLimitDays: 14 };
    }

    // Process renewal
    circulation.renewCount += 1;
    const newDueDate = new Date();
    newDueDate.setDate(newDueDate.getDate() + settings.borrowLimitDays);
    circulation.dueDate = newDueDate;
    circulation.status = 'Issued'; // Reset Overdue to Issued if it was overdue (fines are handled up to return date or logged)
    await circulation.save();

    await logAction(
      req.user._id,
      'RENEW_BOOK',
      `Renewed book "${circulation.book.title}" (Copy: ${circulation.inventory.accessionNumber}) for member ${circulation.member.name}. New Due Date: ${newDueDate.toDateString()}`,
      req
    );

    res.status(200).json({
      success: true,
      message: `Book renewed successfully. New due date is ${newDueDate.toDateString()}`,
      data: circulation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reserve a book
// @route   POST /api/circulation/reserve
// @access  Private (Librarian, Staff, Member)
exports.reserveBook = async (req, res, next) => {
  try {
    const { bookId, memberId } = req.body;

    const userToReserve = req.user.role === 'member' ? req.user.id : memberId;

    const member = await User.findById(userToReserve);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check if member already has this book reserved or issued
    const existing = await Circulation.findOne({
      member: member._id,
      book: book._id,
      status: { $in: ['Issued', 'Reserved', 'Overdue'] },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active check out or reservation for this book',
      });
    }

    const reservationExpiryDate = new Date();
    reservationExpiryDate.setDate(reservationExpiryDate.getDate() + 7); // Holds valid for 7 days

    const receiptId = `REC-RS-${Date.now()}`;

    const reservation = await Circulation.create({
      member: member._id,
      book: book._id,
      type: 'Reservation',
      status: 'Reserved',
      reservationExpiryDate,
      receiptId,
    });

    // Update book stock counters
    await updateBookCounters(book._id);

    // Send email
    const emailHtml = `
      <h1>Book Reservation Confirmed</h1>
      <p>Hello ${member.name},</p>
      <p>Your reservation hold request for the following book has been placed:</p>
      <ul>
        <li><strong>Title:</strong> ${book.title}</li>
        <li><strong>Reservation Date:</strong> ${new Date().toDateString()}</li>
        <li><strong>Hold Expiry Date:</strong> ${reservationExpiryDate.toDateString()}</li>
      </ul>
      <p>We will notify you as soon as a copy becomes available.</p>
    `;

    await sendEmail({
      to: member.email,
      subject: `Book Reserved - ${book.title}`,
      html: emailHtml,
    });

    await logAction(
      req.user._id,
      'RESERVE_BOOK',
      `Reserved book "${book.title}" for member ${member.name}`,
      req
    );

    res.status(201).json({
      success: true,
      message: 'Book reserved successfully',
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a reservation
// @route   POST /api/circulation/reservations/:id/cancel
// @access  Private (Librarian, Staff, Member)
exports.cancelReservation = async (req, res, next) => {
  try {
    const reservation = await Circulation.findById(req.params.id).populate('member').populate('book');
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    if (req.user.role === 'member' && req.user.id !== reservation.member._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel other reservations' });
    }

    reservation.status = 'Cancelled';
    await reservation.save();

    await updateBookCounters(reservation.book._id);

    await logAction(
      req.user._id,
      'CANCEL_RESERVATION',
      `Cancelled reservation for book "${reservation.book.title}" from member ${reservation.member.name}`,
      req
    );

    res.status(200).json({
      success: true,
      message: 'Reservation cancelled successfully',
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all active checkouts or reservations
// @route   GET /api/circulation
// @access  Private (Librarian, Staff)
exports.getCirculations = async (req, res, next) => {
  try {
    const { status, type, search, page = 1, limit = 10 } = req.query;

    const query = {};

    if (status) query.status = status;
    if (type) query.type = type;

    const skip = (page - 1) * limit;

    let circulations = await Circulation.find(query)
      .populate('member')
      .populate('book')
      .populate('inventory')
      .sort('-createdAt');

    // Filter by member details / book title if search is provided
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      circulations = circulations.filter((c) => {
        return (
          (c.member && (searchRegex.test(c.member.name) || searchRegex.test(c.member.membershipId))) ||
          (c.book && searchRegex.test(c.book.title)) ||
          (c.inventory && searchRegex.test(c.inventory.accessionNumber))
        );
      });
    }

    const total = circulations.length;
    const paginatedData = circulations.slice(skip, skip + Number(limit));

    res.status(200).json({
      success: true,
      count: paginatedData.length,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      totalRecords: total,
      data: paginatedData,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Pay an outstanding fine
// @route   POST /api/circulation/fines/:id/pay
// @access  Private (Librarian, Staff)
exports.payFine = async (req, res, next) => {
  try {
    const { paymentMethod, remarks } = req.body;
    const fine = await Fine.findById(req.params.id).populate('member');

    if (!fine) {
      return res.status(404).json({ success: false, message: 'Fine record not found' });
    }

    if (fine.status === 'Paid') {
      return res.status(400).json({ success: false, message: 'Fine is already paid' });
    }

    fine.status = 'Paid';
    fine.paymentDate = new Date();
    fine.paymentMethod = paymentMethod || 'Cash';
    fine.remarks = remarks || 'Paid fine';
    await fine.save();

    // If fine is linked to circulation, we can flag it as finePaid
    if (fine.circulation) {
      const circ = await Circulation.findById(fine.circulation);
      if (circ) {
        circ.finePaid = true;
        await circ.save();
      }
    }

    await logAction(
      req.user._id,
      'PAY_FINE',
      `Processed payment of ₹${fine.amount} for member ${fine.member.name}`,
      req
    );

    res.status(200).json({
      success: true,
      message: 'Fine payment completed successfully',
      data: fine,
    });
  } catch (error) {
    next(error);
  }
};

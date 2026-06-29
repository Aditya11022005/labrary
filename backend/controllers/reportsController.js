const Book = require('../models/Book');
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const Circulation = require('../models/Circulation');
const Fine = require('../models/Fine');
const Procurement = require('../models/Procurement');

// @desc    Get summary stats for books, inventory, members, and cashflow
// @route   GET /api/reports/summary
// @access  Private (Librarian, Staff)
exports.getReportSummary = async (req, res, next) => {
  try {
    const totalBooks = await Book.countDocuments();
    
    // Inventory status aggregate
    const totalCopies = await Inventory.countDocuments();
    const availableCopies = await Inventory.countDocuments({ status: 'Available' });
    const issuedCopies = await Inventory.countDocuments({ status: 'Issued' });
    const reservedCopies = await Inventory.countDocuments({ status: 'Reserved' });
    const lostCopies = await Inventory.countDocuments({ status: 'Lost' });
    const damagedCopies = await Inventory.countDocuments({ status: 'Damaged' });
    const repairCopies = await Inventory.countDocuments({ status: 'Repair' });
    const discardedCopies = await Inventory.countDocuments({ status: 'Discarded' });

    // Members stats
    const totalMembers = await User.countDocuments({ role: 'member' });
    const activeMembers = await User.countDocuments({ role: 'member', status: 'active' });
    const suspendedMembers = await User.countDocuments({ role: 'member', status: 'suspended' });
    
    // Fine stats
    const totalFinesCollected = await Fine.aggregate([
      { $match: { status: 'Paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalFinesPending = await Fine.aggregate([
      { $match: { status: 'Unpaid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // Overdue copies from circulation
    const overdueCopiesCount = await Circulation.countDocuments({ status: 'Overdue' });

    // Procurement stats
    const totalSpentProcurement = await Procurement.aggregate([
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        books: {
          totalTitles: totalBooks,
          totalCopies,
          availableCopies,
          issuedCopies,
          reservedCopies,
          lostCopies,
          damagedCopies,
          repairCopies,
          discardedCopies,
          overdueCopies: overdueCopiesCount,
        },
        members: {
          totalMembers,
          activeMembers,
          suspendedMembers,
        },
        finance: {
          finesCollected: totalFinesCollected[0]?.total || 0,
          finesPending: totalFinesPending[0]?.total || 0,
          totalSpentOnProcurement: totalSpentProcurement[0]?.total || 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get book circulation analytics (most borrowed, least borrowed)
// @route   GET /api/reports/circulation-analytics
// @access  Private (Librarian, Staff)
exports.getCirculationAnalytics = async (req, res, next) => {
  try {
    // Top 10 most borrowed books
    const mostBorrowed = await Circulation.aggregate([
      { $match: { type: 'Issue' } },
      { $group: { _id: '$book', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'books',
          localField: '_id',
          foreignField: '_id',
          as: 'bookDetails',
        },
      },
      { $unwind: '$bookDetails' },
      {
        $project: {
          _id: 1,
          count: 1,
          title: '$bookDetails.title',
          bookCode: '$bookDetails.bookCode',
          isbn: '$bookDetails.isbn',
        },
      },
    ]);

    // Top 10 least borrowed books (books that exist but have minimal or zero borrows)
    // To make it simple, we aggregate and list bottom ones, or list books that have 0 checkouts
    const leastBorrowed = await Book.find()
      .select('title bookCode isbn quantity issuedCount')
      .sort('issuedCount')
      .limit(10);

    res.status(200).json({
      success: true,
      data: {
        mostBorrowed,
        leastBorrowed,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed report data for CSV/PDF export
// @route   GET /api/reports/export/:type
// @access  Private (Librarian, Staff)
exports.getExportReport = async (req, res, next) => {
  try {
    const { type } = req.params;
    let data = [];

    switch (type) {
      case 'books':
        data = await Book.find().sort('title');
        break;
      case 'inventory':
        data = await Inventory.find().populate('book').sort('accessionNumber');
        break;
      case 'procurement':
        data = await Procurement.find().populate('supplier').populate('items.book').sort('-purchaseDate');
        break;
      case 'members':
        data = await User.find({ role: 'member' }).sort('name');
        break;
      case 'circulation':
        data = await Circulation.find().populate('member').populate('book').populate('inventory').sort('-createdAt');
        break;
      case 'fines':
        data = await Fine.find().populate('member').populate({
          path: 'circulation',
          populate: { path: 'book' },
        }).sort('-createdAt');
        break;
      case 'lost-damaged':
        data = await Inventory.find({ status: { $in: ['Lost', 'Damaged'] } }).populate('book').sort('status');
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid report type' });
    }

    res.status(200).json({
      success: true,
      reportType: type,
      data,
    });
  } catch (error) {
    next(error);
  }
};

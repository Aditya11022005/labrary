const Book = require('../models/Book');
const User = require('../models/User');
const Circulation = require('../models/Circulation');
const Fine = require('../models/Fine');
const AuditLog = require('../models/AuditLog');
const Sale = require('../models/Sale');
const Quote = require('../models/Quote');

// @desc    Get dashboard metrics, charts data and alerts
// @route   GET /api/dashboard
// @access  Private (Librarian, Staff, Member)
exports.getDashboardData = async (req, res, next) => {
  try {
    const isMember = req.user.role === 'member';

    if (isMember) {
      // Return member specific dashboard data
      const totalIssued = await Circulation.countDocuments({
        member: req.user.id,
        status: { $in: ['Issued', 'Overdue'] },
      });

      const totalFines = await Fine.aggregate([
        { $match: { member: req.user._id, status: 'Unpaid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);

      const historyCount = await Circulation.countDocuments({
        member: req.user.id,
        status: 'Returned',
      });

      const activeReservations = await Circulation.countDocuments({
        member: req.user.id,
        status: 'Reserved',
      });

      // Recent borrowings
      const recentBorrowings = await Circulation.find({ member: req.user.id })
        .populate('book')
        .sort('-createdAt')
        .limit(5);

      return res.status(200).json({
        success: true,
        data: {
          isMember: true,
          kpis: {
            issuedBooks: totalIssued,
            outstandingFines: totalFines[0]?.total || 0,
            borrowedHistory: historyCount,
            activeReservations,
          },
          recentBorrowings,
        },
      });
    }

    // Librarian / Staff Dashboard
    const totalBooks = await Book.countDocuments();
    const issuedBooks = await Circulation.countDocuments({ status: { $in: ['Issued', 'Overdue'] } });
    
    // Check overdue specifically
    const overdueBooks = await Circulation.countDocuments({ status: 'Overdue' });
    
    const activeMembers = await User.countDocuments({ role: 'member', status: { $in: ['active', 'pending'] } });

    const totalFinesUnpaid = await Fine.aggregate([
      { $match: { status: 'Unpaid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // Total Completed Sales Amount (Revenue)
    const salesStats = await Sale.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);
    const totalSalesAmount = salesStats[0]?.total || 0;

    // Total active Quotes Count
    const activeQuotesCount = await Quote.countDocuments({ status: { $in: ['Draft', 'Sent'] } });

    // Low stock alerts (e.g. quantity < 2)
    const lowStockBooks = await Book.find({ availableCount: { $lt: 2 } })
      .select('title bookCode availableCount quantity')
      .limit(5);

    // Overdue list
    const overdueList = await Circulation.find({ status: 'Overdue' })
      .populate('member', 'name membershipId email')
      .populate('book', 'title bookCode')
      .populate('inventory', 'accessionNumber')
      .limit(5);

    // Recent activities (Audit Logs)
    const recentActivities = await AuditLog.find()
      .populate('user', 'name role')
      .sort('-createdAt')
      .limit(8);

    // Charts Data: Category distribution
    const categoryDistribution = await Book.aggregate([
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    // Monthly circulation charts data (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const monthlyCirculation = await Circulation.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$createdAt' },
            year: { $year: '$createdAt' },
            type: '$type',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        isMember: false,
        kpis: {
          totalBooks,
          issuedBooks,
          overdueBooks,
          activeMembers,
          unpaidFines: totalFinesUnpaid[0]?.total || 0,
          totalSales: totalSalesAmount,
          activeQuotes: activeQuotesCount
        },
        lowStockBooks,
        overdueList,
        recentActivities,
        charts: {
          categoryDistribution,
          monthlyCirculation,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

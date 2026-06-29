const User = require('../models/User');
const Circulation = require('../models/Circulation');
const Fine = require('../models/Fine');
const logAction = require('../utils/auditLogger');

// @desc    Get all members with filters and search
// @route   GET /api/members
// @access  Private (Librarian, Staff)
exports.getMembers = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    const query = { role: 'member' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { membershipId: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const members = await User.find(query)
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      count: members.length,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      totalMembers: total,
      data: members,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get member details along with borrow history and unpaid fines
// @route   GET /api/members/:id
// @access  Private (Librarian, Staff, Member)
exports.getMember = async (req, res, next) => {
  try {
    // If request user is a member, they can only view their own profile
    if (req.user.role === 'member' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view other profiles' });
    }

    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    // Get active checkouts and reservations
    const activeCirculations = await Circulation.find({
      member: member._id,
      status: { $in: ['Issued', 'Reserved', 'Overdue'] },
    }).populate('book').populate('inventory');

    // Get history
    const history = await Circulation.find({
      member: member._id,
      status: { $in: ['Returned', 'Cancelled'] },
    }).populate('book').sort('-updatedAt');

    // Get fines
    const fines = await Fine.find({ member: member._id }).populate({
      path: 'circulation',
      populate: { path: 'book' },
    }).sort('-createdAt');

    res.status(200).json({
      success: true,
      data: member,
      activeCirculations,
      history,
      fines,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Librarian creates a member manually
// @route   POST /api/members
// @access  Private (Librarian)
exports.createMember = async (req, res, next) => {
  try {
    const { name, email, password, address, idProof, borrowLimit, expiryDate, role } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const year = new Date().getFullYear();
    const targetRole = role === 'staff' ? 'staff' : 'member';
    const count = await User.countDocuments({ role: targetRole });
    const prefix = targetRole === 'staff' ? 'STF' : 'MEM';
    const membershipId = `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;

    // Automatically generate QR Membership card string
    const qrCodeVal = `${prefix}-${membershipId}`;

    const member = await User.create({
      name,
      email,
      password,
      role: targetRole,
      membershipId,
      address,
      idProof,
      borrowLimit: borrowLimit || 5,
      expiryDate: expiryDate ? new Date(expiryDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      isVerified: true, // Created by librarian, pre-verified
      status: 'active',
      qrCode: qrCodeVal,
    });

    await logAction(req.user._id, 'CREATE_MEMBER', `Created ${targetRole}: ${name} (${membershipId})`, req);

    res.status(201).json({
      success: true,
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update member profile (librarian or self)
// @route   PUT /api/members/:id
// @access  Private (Librarian, Member)
exports.updateMember = async (req, res, next) => {
  try {
    if (req.user.role === 'member' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update other profiles' });
    }

    const { name, address, idProof, borrowLimit, expiryDate, status } = req.body;

    let member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    const updateData = {
      name: name || member.name,
      address: address !== undefined ? address : member.address,
      idProof: idProof !== undefined ? idProof : member.idProof,
    };

    // Only librarians can update limits, status and expiry
    if (req.user.role === 'librarian') {
      if (borrowLimit) updateData.borrowLimit = Number(borrowLimit);
      if (expiryDate) updateData.expiryDate = new Date(expiryDate);
      if (status) updateData.status = status;
    }

    member = await User.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    await logAction(req.user._id, 'UPDATE_MEMBER', `Updated member profile: ${member.name}`, req);

    res.status(200).json({
      success: true,
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete member
// @route   DELETE /api/members/:id
// @access  Private (Librarian)
exports.deleteMember = async (req, res, next) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    // Check active borrowings or unpaid fines
    const activeBorrows = await Circulation.countDocuments({
      member: member._id,
      status: { $in: ['Issued', 'Overdue'] },
    });

    const unpaidFines = await Fine.countDocuments({
      member: member._id,
      status: 'Unpaid',
    });

    if (activeBorrows > 0 || unpaidFines > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete member with active book checkouts or unpaid fines',
      });
    }

    await member.deleteOne();

    await logAction(req.user._id, 'DELETE_MEMBER', `Deleted member: ${member.name}`, req);

    res.status(200).json({
      success: true,
      message: 'Member deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update member status (approve/suspend)
// @route   PUT /api/members/:id/status
// @access  Private (Librarian, Staff)
exports.updateMemberStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    let member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    member.status = status;
    await member.save();

    await logAction(req.user._id, 'UPDATE_MEMBER_STATUS', `Changed status of member ${member.name} to ${status}`, req);

    res.status(200).json({
      success: true,
      message: `Member status updated to ${status} successfully`,
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

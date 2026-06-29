const mongoose = require('mongoose');

const CirculationSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    inventory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inventory', // Optional for pure reservations
    },
    type: {
      type: String,
      enum: ['Issue', 'Reservation'],
      required: true,
    },
    issueDate: {
      type: Date,
    },
    dueDate: {
      type: Date,
    },
    returnDate: {
      type: Date,
    },
    renewCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['Issued', 'Returned', 'Overdue', 'Reserved', 'Cancelled'],
      default: 'Issued',
    },
    fineAmount: {
      type: Number,
      default: 0,
    },
    finePaid: {
      type: Boolean,
      default: false,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    returnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reservationExpiryDate: {
      type: Date,
    },
    receiptId: {
      type: String,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Circulation', CirculationSchema);

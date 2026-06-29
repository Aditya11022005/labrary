const mongoose = require('mongoose');

const QuoteSchema = new mongoose.Schema({
  quoteNumber: {
    type: String,
    required: true,
    unique: true
  },
  clientType: {
    type: String,
    enum: ['Member', 'Walk-in'],
    default: 'Member'
  },
  member: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  walkInClient: {
    name: String,
    email: String,
    phone: String,
    address: String
  },
  items: [{
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: false
    },
    title: {
      type: String,
      required: true
    },
    proposedPrice: {
      type: Number,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      default: 1
    },
    total: {
      type: Number,
      required: true
    }
  }],
  subtotal: {
    type: Number,
    required: true
  },
  discount: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true
  },
  validUntil: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'],
    default: 'Draft'
  },
  remarks: String
}, {
  timestamps: true
});

module.exports = mongoose.model('Quote', QuoteSchema);

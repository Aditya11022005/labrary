const mongoose = require('mongoose');

const BookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a book title'],
      trim: true,
    },
    isbn: {
      type: String,
      required: [true, 'Please add ISBN'],
      unique: true,
      trim: true,
    },
    barcode: {
      type: String,
      unique: true,
      sparse: true,
    },
    qrCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    bookCode: {
      type: String,
      required: [true, 'Please add Book Code'],
      unique: true,
    },
    images: {
      type: [String],
      default: [],
    },
    categories: {
      type: [String],
      required: true,
    },
    authors: {
      type: [String],
      required: true,
    },
    publishers: {
      type: [String],
      required: true,
    },
    language: {
      type: String,
      required: true,
    },
    edition: {
      type: String,
      default: '1st',
    },
    volume: {
      type: String,
      default: '1',
    },
    keywords: {
      type: [String],
      default: [],
    },
    bookSource: {
      type: String,
      enum: ['Purchased', 'Donation', 'Government', 'Transfer'],
      default: 'Purchased',
    },
    location: {
      floor: { type: String, default: '' },
      section: { type: String, default: '' },
      rack: { type: String, default: '' },
      shelf: { type: String, default: '' },
    },
    quantity: {
      type: Number,
      default: 1,
    },
    availableCount: {
      type: Number,
      default: 1,
    },
    issuedCount: {
      type: Number,
      default: 0,
    },
    reservedCount: {
      type: Number,
      default: 0,
    },
    lostCount: {
      type: Number,
      default: 0,
    },
    damagedCount: {
      type: Number,
      default: 0,
    },
    repairCount: {
      type: Number,
      default: 0,
    },
    discardedCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Book', BookSchema);

const mongoose = require('mongoose');

const InventorySchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    accessionNumber: {
      type: String,
      required: [true, 'Please add Accession Number'],
      unique: true,
    },
    status: {
      type: String,
      enum: ['Available', 'Issued', 'Reserved', 'Lost', 'Damaged', 'Repair', 'Discarded'],
      default: 'Available',
    },
    remarks: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Inventory', InventorySchema);

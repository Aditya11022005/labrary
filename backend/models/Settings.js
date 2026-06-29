const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema(
  {
    libraryName: {
      type: String,
      default: 'Labrary ERP',
    },
    email: {
      type: String,
      default: 'info@labraryerp.com',
    },
    phone: {
      type: String,
      default: '+1234567890',
    },
    address: {
      type: String,
      default: '123 Library Street, Book City',
    },
    logo: {
      type: String,
      default: '',
    },
    smtpHost: {
      type: String,
      default: 'smtp.mailtrap.io',
    },
    smtpPort: {
      type: Number,
      default: 2525,
    },
    smtpUser: {
      type: String,
      default: '',
    },
    smtpPass: {
      type: String,
      default: '',
    },
    smtpFrom: {
      type: String,
      default: 'noreply@labraryerp.com',
    },
    cloudinaryCloudName: {
      type: String,
      default: '',
    },
    cloudinaryApiKey: {
      type: String,
      default: '',
    },
    cloudinaryApiSecret: {
      type: String,
      default: '',
    },
    finePerDay: {
      type: Number,
      default: 5,
    },
    borrowLimitDays: {
      type: Number,
      default: 14,
    },
    maxBorrowBooks: {
      type: Number,
      default: 5,
    },
    gracePeriodDays: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Settings', SettingsSchema);

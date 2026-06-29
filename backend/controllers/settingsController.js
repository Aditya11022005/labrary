const Settings = require('../models/Settings');
const User = require('../models/User');
const Book = require('../models/Book');
const Inventory = require('../models/Inventory');
const Circulation = require('../models/Circulation');
const Fine = require('../models/Fine');
const Supplier = require('../models/Supplier');
const Procurement = require('../models/Procurement');
const AuditLog = require('../models/AuditLog');
const logAction = require('../utils/auditLogger');
const fs = require('fs');
const path = require('path');

// @desc    Get dynamic library settings
// @route   GET /api/settings
// @access  Public
exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Update library settings
// @route   PUT /api/settings
// @access  Private (Librarian)
exports.updateSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    // If logo file is uploaded, process it
    if (req.file) {
      const { uploadToCloudinary } = require('../utils/upload');
      settings.logo = await uploadToCloudinary(req.file.path);
    }

    const fieldsToUpdate = { ...req.body };
    delete fieldsToUpdate.logo; // Logo handled above

    settings = await Settings.findByIdAndUpdate(settings._id, fieldsToUpdate, {
      new: true,
      runValidators: true,
    });

    await logAction(req.user._id, 'UPDATE_SETTINGS', 'Updated library system settings', req);

    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Backup whole database to a JSON file
// @route   POST /api/settings/backup
// @access  Private (Librarian)
exports.backupDatabase = async (req, res, next) => {
  try {
    const backupData = {
      users: await User.find(),
      books: await Book.find(),
      inventories: await Inventory.find(),
      circulations: await Circulation.find(),
      fines: await Fine.find(),
      suppliers: await Supplier.find(),
      procurements: await Procurement.find(),
      settings: await Settings.find(),
      auditLogs: await AuditLog.find(),
      backupDate: new Date(),
    };

    const backupsDir = path.join(__dirname, '../backups');
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    const fileName = `backup-${Date.now()}.json`;
    const filePath = path.join(backupsDir, fileName);
    
    fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));

    await logAction(req.user._id, 'BACKUP_DB', `Created database backup: ${fileName}`, req);

    // Express can download this file
    res.download(filePath, fileName, (err) => {
      if (err) {
        console.error(`Backup download error: ${err.message}`);
      }
      // Delete temporary backup file after download
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (unlinkErr) {
        console.error(`Error deleting backup file: ${unlinkErr.message}`);
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Restore database from a uploaded JSON file
// @route   POST /api/settings/restore
// @access  Private (Librarian)
exports.restoreDatabase = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a backup JSON file' });
    }

    const backupFilePath = req.file.path;
    const backupRaw = fs.readFileSync(backupFilePath, 'utf8');
    const backupData = JSON.parse(backupRaw);

    // Validate structure
    if (!backupData.users || !backupData.books || !backupData.inventories) {
      return res.status(400).json({ success: false, message: 'Invalid backup file structure' });
    }

    // Clear existing collections
    await User.deleteMany();
    await Book.deleteMany();
    await Inventory.deleteMany();
    await Circulation.deleteMany();
    await Fine.deleteMany();
    await Supplier.deleteMany();
    await Procurement.deleteMany();
    await Settings.deleteMany();
    await AuditLog.deleteMany();

    // Insert backup data
    if (backupData.users && backupData.users.length > 0) await User.insertMany(backupData.users);
    if (backupData.books && backupData.books.length > 0) await Book.insertMany(backupData.books);
    if (backupData.inventories && backupData.inventories.length > 0) await Inventory.insertMany(backupData.inventories);
    if (backupData.circulations && backupData.circulations.length > 0) await Circulation.insertMany(backupData.circulations);
    if (backupData.fines && backupData.fines.length > 0) await Fine.insertMany(backupData.fines);
    if (backupData.suppliers && backupData.suppliers.length > 0) await Supplier.insertMany(backupData.suppliers);
    if (backupData.procurements && backupData.procurements.length > 0) await Procurement.insertMany(backupData.procurements);
    if (backupData.settings && backupData.settings.length > 0) await Settings.insertMany(backupData.settings);
    if (backupData.auditLogs && backupData.auditLogs.length > 0) await AuditLog.insertMany(backupData.auditLogs);

    // Delete temp uploaded file
    try {
      fs.unlinkSync(backupFilePath);
    } catch (err) {
      console.error(err);
    }

    await logAction(req.user._id, 'RESTORE_DB', 'Restored database from file', req);

    res.status(200).json({
      success: true,
      message: 'Database restored successfully',
    });
  } catch (error) {
    next(error);
  }
};

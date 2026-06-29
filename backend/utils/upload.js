const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;

// Ensure local uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Local Storage Config
const localStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: localStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|webp|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (JPEG, JPG, PNG, WEBP) and PDF files are allowed!'));
  },
});

// Helper function to upload an existing file to Cloudinary if configured
const uploadToCloudinary = async (filePath) => {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      // Cloudinary not configured, return relative local path
      const relativePath = '/uploads/' + path.basename(filePath);
      return relativePath;
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });

    const result = await cloudinary.uploader.upload(filePath, {
      folder: 'labrary',
    });

    // Delete local temp file after uploading to Cloudinary
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error(`Error deleting temp file: ${err.message}`);
    }

    return result.secure_url;
  } catch (error) {
    console.error(`Cloudinary upload failed: ${error.message}. Using local path.`);
    return '/uploads/' + path.basename(filePath);
  }
};

module.exports = {
  upload,
  uploadToCloudinary,
};

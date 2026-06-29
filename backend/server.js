const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');
const User = require('./models/User');

// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enable CORS
app.use(cors());

// Set security headers
app.use(
  helmet({
    crossOriginResourcePolicy: false, // Allow loading local uploads in browser
  })
);

// Dev logging middleware
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Static folder for uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount routers
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/books', require('./routes/bookRoutes'));
app.use('/api/members', require('./routes/memberRoutes'));
app.use('/api/circulation', require('./routes/circulationRoutes'));
app.use('/api/procurement', require('./routes/procurementRoutes'));
app.use('/api/reports', require('./routes/reportsRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/sales', require('./routes/salesRoutes'));

// Root route
app.get('/', (req, res) => {
  res.send('Labrary Enterprise ERP API is running');
});

// Centralized error handler
app.use(errorHandler);

// Seed default Librarian user if not exists
const seedLibrarian = async () => {
  try {
    const librarianCount = await User.countDocuments({ role: 'librarian' });
    if (librarianCount === 0) {
      await User.create({
        name: 'Head Librarian',
        email: 'librarian@labrary.com',
        password: 'librarian123', // Will be hashed by UserSchema pre-save
        role: 'librarian',
        status: 'active',
        isVerified: true,
      });
      console.log('Seeded default librarian user: librarian@labrary.com / librarian123');
    }
  } catch (error) {
    console.error(`Failed to seed librarian: ${error.message}`);
  }
};

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  await seedLibrarian();
});

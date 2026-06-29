const nodemailer = require('nodemailer');
const Settings = require('../models/Settings');

/**
 * Send an email using SMTP configurations from DB or env variables.
 * Falls back to logging to console if no SMTP credentials are configured.
 */
const sendEmail = async ({ to, subject, html }) => {
  try {
    // Fetch dynamic SMTP settings from DB
    let settings = await Settings.findOne();
    if (!settings) {
      settings = {};
    }

    const host = settings.smtpHost || process.env.SMTP_HOST || '';
    const port = settings.smtpPort || process.env.SMTP_PORT || 2525;
    const user = settings.smtpUser || process.env.SMTP_USER || '';
    const pass = settings.smtpPass || process.env.SMTP_PASS || '';
    const from = settings.smtpFrom || process.env.SMTP_FROM || 'noreply@labraryerp.com';

    if (!user || !pass) {
      console.log('================ MOCK EMAIL SENT ================');
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`HTML Body:\n${html}`);
      console.log('==================================================');
      return { message: 'Mock email logged successfully' };
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      auth: {
        user,
        pass,
      },
    });

    const mailOptions = {
      from: `"${settings.libraryName || 'Labrary ERP'}" <${from}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`Email send failed: ${error.message}`);
    // Do not throw error so the server process doesn't crash on email failures
    return { error: error.message };
  }
};

module.exports = sendEmail;

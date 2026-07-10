import nodemailer from 'nodemailer';

let transporter = null;

// Initialize transporter based on service
export const initializeTransporter = async () => {
  if (process.env.EMAIL_SERVICE === 'ethereal') {
    // Ethereal Email - Fresh test account
    try {
      console.log('📧 Creating Ethereal test account...');
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log(`✅ Email initialized with test account: ${testAccount.user}`);
    } catch (error) {
      console.error('❌ Failed to create test account:', error.message);
      throw error;
    }
  } else if (process.env.EMAIL_SERVICE === 'mailtrap') {
    transporter = nodemailer.createTransport({
      host: 'live.smtp.mailtrap.io',
      port: 587,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
    console.log('✅ Email initialized with Mailtrap');
  } else if (process.env.EMAIL_SERVICE === 'gmail') {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
    console.log('✅ Email initialized with Gmail');
  } else {
    // Default to Ethereal
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log(`✅ Email initialized with default Ethereal test account`);
    } catch (error) {
      console.error('❌ Failed to initialize email:', error.message);
      throw error;
    }
  }
};

// Get the current transporter
export const getTransporter = () => {
  if (!transporter) {
    throw new Error('Email transporter not initialized. Call initializeTransporter first.');
  }
  return transporter;
};

export default transporter;

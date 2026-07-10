import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

import Admin from './models/Admin.js';

const seedEmail = process.env.SEED_ADMIN_EMAIL || 'dprasad@mictech.ac.in';
const seedName = process.env.SEED_ADMIN_NAME || 'D Prasad';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    const existing = await Admin.findOne({ email: seedEmail.toLowerCase() });
    if (existing) {
      console.log(`⚠️ Admin already exists: ${existing.email}`);
      process.exit(0);
    }

    const admin = await Admin.create({
      name: seedName,
      email: seedEmail.toLowerCase(),
      role: 'admin',
    });

    console.log('✅ Admin created successfully!');
    console.log('📧 Email:', admin.email);
    console.log('🔑 Password: None required (OTP-based login)');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
};

run();

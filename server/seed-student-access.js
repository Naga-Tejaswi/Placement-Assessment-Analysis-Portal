import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Student from './models/Student.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const seedStudentAccess = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    const studentEmail = 'pennanagatejaswi@mictech.edu.in';
    const existingStudent = await Student.findOne({ email: studentEmail });

    if (existingStudent) {
      console.log('⚠️ Student already exists:', existingStudent.email);
      process.exit(0);
    }

    const student = await Student.create({
      name: 'Pennan Agatejaswi',
      email: studentEmail,
      phone: '9999999999',
      rollNumber: 'MIC2024003',
      year: 1,
      branch: 'CSE',
      section: 'A',
    });

    console.log('✅ Student created successfully!');
    console.log('📧 Email:', student.email);
    console.log('🔑 Login by selecting Student and requesting OTP');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding student:', error.message);
    process.exit(1);
  }
};

seedStudentAccess();

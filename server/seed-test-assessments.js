import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Student from './models/Student.js';
import WeeklyAssessment from './models/WeeklyAssessment.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const seedTestAssessments = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    // Get some students
    const students = await Student.find().limit(10);
    
    if (students.length === 0) {
      console.log('❌ No students found. Please seed students first.');
      process.exit(1);
    }

    console.log(`Found ${students.length} students`);

    // Create assessments for Week 1 for these students
    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      const assessment = new WeeklyAssessment({
        studentId: student._id,
        week: 'Week 1',
        aptitude: Math.floor(Math.random() * 100),
        verbal: Math.floor(Math.random() * 100),
        coding: Math.floor(Math.random() * 100),
        total: Math.floor(Math.random() * 100),
        remarks: 'Good',
        submittedDate: new Date(),
      });
      await assessment.save();
      console.log(`✅ Assessment created for ${student.name} (${student.email})`);
    }

    console.log(`✅ Created ${students.length} test assessments for Week 1`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding assessments:', error.message);
    process.exit(1);
  }
};

seedTestAssessments();

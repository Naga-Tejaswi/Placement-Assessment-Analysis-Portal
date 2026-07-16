import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import connectDB from '../config/database.js';
import Student from '../models/Student.js';
import WeeklyAssessment from '../models/WeeklyAssessment.js';
import UploadedFile from '../models/UploadedFile.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const uploadsFolder = path.join(process.cwd(), 'uploads');

const run = async () => {
  try {
    await connectDB();

    const studentCountBefore = await Student.countDocuments();
    const deletedStudents = await Student.deleteMany({});

    const assessmentsCountBefore = await WeeklyAssessment.countDocuments();
    const deletedAssessments = await WeeklyAssessment.deleteMany({});

    // Remove uploaded files from disk and DB
    const uploadedFiles = await UploadedFile.find();
    let filesRemoved = 0;
    for (const file of uploadedFiles) {
      try {
        const absolutePath = path.resolve(file.path);
        if (fs.existsSync(absolutePath)) {
          fs.unlinkSync(absolutePath);
          filesRemoved += 1;
        }
      } catch (err) {
        console.error('Failed to remove file', file.path, err.message);
      }
    }
    const removedUploadRecords = await UploadedFile.deleteMany({});

    console.log('Deletion summary:');
    console.log(`Students before: ${studentCountBefore}, deleted: ${deletedStudents.deletedCount || deletedStudents.n || 0}`);
    console.log(`Assessments before: ${assessmentsCountBefore}, deleted: ${deletedAssessments.deletedCount || deletedAssessments.n || 0}`);
    console.log(`Uploaded files removed from disk: ${filesRemoved}, upload records deleted: ${removedUploadRecords.deletedCount || removedUploadRecords.n || 0}`);

    process.exit(0);
  } catch (err) {
    console.error('Error during deletion:', err);
    process.exit(1);
  }
};

run();

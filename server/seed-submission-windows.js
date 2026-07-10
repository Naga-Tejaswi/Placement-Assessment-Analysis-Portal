import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import WeekSubmissionWindow from './models/WeekSubmissionWindow.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const seedSubmissionWindows = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    const weeks = ['Week 1', 'Week 2', 'Week 3', 'Grand Test'];

    await WeekSubmissionWindow.deleteMany({ week: { $nin: weeks } });
    console.log('✅ Removed extra weeks');

    for (const week of weeks) {
      const existing = await WeekSubmissionWindow.findOne({ week });

      if (existing) {
        console.log(`⚠️ ${week} already exists`);
      } else {
        await WeekSubmissionWindow.create({
          week,
          isOpen: false,
          description: `Submission window for ${week}`,
        });
        console.log(`✅ ${week} created`);
      }
    }

    console.log('✅ Submission windows seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding submission windows:', error.message);
    process.exit(1);
  }
};

seedSubmissionWindows();

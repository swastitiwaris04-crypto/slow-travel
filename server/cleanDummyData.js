import 'dotenv/config';
import mongoose from 'mongoose';
import { SiteContent, Testimonial } from './models/cms.js';

const DUMMY_TEAM_NAMES = new Set(['Ananya Rao', 'Rohan Deshmukh', 'Meera Nair', 'Kabir Sen']);
const DUMMY_REVIEW_AUTHORS = ['Priya Menon', 'Daniel Brooks', 'Shruti Kulkarni', 'Arjun Malhotra'];

await mongoose.connect(process.env.MONGO_URI);

const aboutDoc = await SiteContent.findOne({ key: 'about' });
let removedTeam = 0;
if (aboutDoc?.data && Array.isArray(aboutDoc.data.team)) {
  const filtered = aboutDoc.data.team.filter(m => !DUMMY_TEAM_NAMES.has(m?.name));
  removedTeam = aboutDoc.data.team.length - filtered.length;
  if (removedTeam > 0) {
    aboutDoc.data = { ...aboutDoc.data, team: filtered };
    aboutDoc.markModified('data');
    await aboutDoc.save();
  }
}

const deletedReviews = await Testimonial.deleteMany({
  source: 'admin',
  authorName: { $in: DUMMY_REVIEW_AUTHORS }
});

console.log(`Cleanup complete: removed ${removedTeam} dummy team member(s) and ${deletedReviews.deletedCount} dummy review(s).`);
await mongoose.disconnect();

import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from './models/user.js';

await mongoose.connect(process.env.MONGO_URI);
const u = await User.findOneAndUpdate(
  { email: process.argv[2].toLowerCase() },
  { $addToSet: { roles: 'admin' } }, { returnDocument : 'after' });
console.log(u ? `${u.email} is now admin` : 'User not found');
await mongoose.disconnect();
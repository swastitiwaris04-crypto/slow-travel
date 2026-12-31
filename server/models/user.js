import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  roles: {
    type: [String],
    enum: ['traveler', 'provider', 'admin', 'editor', 'hr', 'support'],
    default: ['traveler']
  }
}, { timestamps: true }));

export const ProviderProfile = model('ProviderProfile', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  phone: String,
  city: String,
  bio: String,
  services: { type: [String], enum: ['rental', 'tutor', 'club'], default: [] },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
}, { timestamps: true }));
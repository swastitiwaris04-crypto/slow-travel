import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const city = { type: Schema.Types.ObjectId, ref: 'City', required: true };
const common = {
  city,
  owner: { type: Schema.Types.ObjectId, ref: 'User' },
  monthlyPrice: Number,
  description: String,
  active: { type: Boolean, default: true }
};

export const City = model('City', new Schema({ name: String, country: String }));
export const Rental = model('Rental', new Schema({ ...common, title: String }, { timestamps: true }));
export const Tutor = model('Tutor', new Schema({ ...common, name: String, language: String }, { timestamps: true }));
export const Club = model('Club', new Schema({ ...common, name: String }, { timestamps: true }));

const part = new Schema({
  type: { type: String, enum: ['rental', 'tutor', 'club'] },
  item: { type: Schema.Types.ObjectId },
  provider: { type: Schema.Types.ObjectId, ref: 'User' },
  title: String,
  monthlyPrice: Number,
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' }
}, { _id: false });

export const Booking = model('Booking', new Schema({
  traveler: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  city: { type: Schema.Types.ObjectId, ref: 'City' },
  months: { type: Number, min: 1, max: 3 },
  parts: [part],
  total: Number,
  commission: Number
}, { timestamps: true }));
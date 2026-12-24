import 'dotenv/config';
import mongoose from 'mongoose';
import { City, Rental, Tutor, Club } from './models/index.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([City, Rental, Tutor, Club].map(m => m.deleteMany()));

const data = [
  { name: 'Goa', language: 'Konkani', rents: [['Beach studio', 22000], ['Village homestay', 15000], ['2BHK apartment', 30000]] },
  { name: 'Jaipur', language: 'Hindi', rents: [['Old city haveli room', 14000], ['Modern studio', 18000], ['Garden cottage', 21000]] },
  { name: 'Pondicherry', language: 'French', rents: [['French quarter flat', 19000], ['Seaside room', 16000], ['Heritage villa', 28000]] }
];

for (const d of data) {
  const c = await City.create({ name: d.name, country: 'India' });
  await Rental.insertMany(d.rents.map(([title, monthlyPrice]) => ({ city: c._id, title, monthlyPrice })));
  await Tutor.insertMany([
    { city: c._id, name: `${d.language} group classes`, language: d.language, monthlyPrice: 2500 },
    { city: c._id, name: `${d.language} private tutor`, language: d.language, monthlyPrice: 5000 }
  ]);
  await Club.insertMany([
    { city: c._id, name: `${d.name} walking club`, monthlyPrice: 800 },
    { city: c._id, name: `${d.name} cooking circle`, monthlyPrice: 1500 },
    { city: c._id, name: `${d.name} photography club`, monthlyPrice: 1200 }
  ]);
}

console.log('Seeded');
await mongoose.disconnect();
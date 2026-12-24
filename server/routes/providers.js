import { Router } from 'express';
import mongoose from 'mongoose';
import { ProviderProfile } from '../models/user.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { City, Rental, Tutor, Club, Booking } from '../models/index.js';

const router = Router();
router.use(requireAuth, requireRole('provider'));

const MODELS = { rental: Rental, tutor: Tutor, club: Club };
const nameField = type => (type === 'rental' ? 'title' : 'name');

router.get('/listings', async (req, res) => {
  const profile = await ProviderProfile.findOne({ user: req.user.id });
  const mine = { owner: req.user.id };
  const [rentals, tutors, clubs] = await Promise.all(
    [Rental, Tutor, Club].map(m => m.find(mine).sort('-createdAt')));
  res.json({ profile, rentals, tutors, clubs });
});

router.post('/listings', async (req, res) => {
  const { type, city, title, price, language, description } = req.body ?? {};
  const Model = MODELS[type];
  const profile = await ProviderProfile.findOne({ user: req.user.id });

  if (!Model || !profile?.services.includes(type))
    return res.status(400).json({ error: 'You have not signed up to offer this service' });
  if (!title?.trim() || !(Number(price) > 0))
    return res.status(400).json({ error: 'Title and a price above 0 are required' });
  if (!mongoose.isValidObjectId(city) || !(await City.exists({ _id: city })))
    return res.status(400).json({ error: 'Choose a valid city' });
  if (type === 'tutor' && !language?.trim())
    return res.status(400).json({ error: 'Language is required for tutors' });

  const doc = await Model.create({
    city, owner: req.user.id, monthlyPrice: Number(price), description,
    [nameField(type)]: title.trim(),
    ...(type === 'tutor' && { language: language.trim() })
  });
  res.status(201).json(doc);
});

router.patch('/listings/:type/:id', async (req, res) => {
  const Model = MODELS[req.params.type];
  if (!Model || !mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ error: 'Bad request' });

  const update = {};
  if (typeof req.body?.active === 'boolean') update.active = req.body.active;
  if (Number(req.body?.price) > 0) update.monthlyPrice = Number(req.body.price);

  const doc = await Model.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id }, update, { returnDocument: 'after' });
  doc ? res.json(doc) : res.status(404).json({ error: 'Listing not found' });
});

router.delete('/listings/:type/:id', async (req, res) => {
  const Model = MODELS[req.params.type];
  if (!Model || !mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ error: 'Bad request' });
  const doc = await Model.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  doc ? res.json({ ok: true }) : res.status(404).json({ error: 'Listing not found' });
});

router.get('/requests', async (req, res) => {
  const bookings = await Booking.find({ 'parts.provider': req.user.id })
    .sort('-createdAt').populate('traveler', 'name email').populate('city', 'name');

  res.json(bookings.flatMap(b => b.parts
    .filter(p => String(p.provider) === req.user.id)
    .map(p => ({
      bookingId: b._id, type: p.type, title: p.title, monthlyPrice: p.monthlyPrice,
      status: p.status, months: b.months, city: b.city?.name,
      traveler: b.traveler?.name,
      travelerEmail: p.status === 'accepted' ? b.traveler?.email : undefined,
      createdAt: b.createdAt
    }))));
});

router.patch('/requests/:bookingId/:type', async (req, res) => {
  const { status } = req.body ?? {};
  if (!['accepted', 'rejected'].includes(status) || !mongoose.isValidObjectId(req.params.bookingId))
    return res.status(400).json({ error: 'Bad request' });

  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.bookingId,
      parts: { $elemMatch: { type: req.params.type, provider: req.user.id, status: 'pending' } } },
    { $set: { 'parts.$.status': status } },
    { returnDocument: 'after' });

  booking ? res.json({ ok: true }) : res.status(404).json({ error: 'Request not found or already answered' });
});

export default router;
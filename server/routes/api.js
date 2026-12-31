import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Router } from 'express';
import { City, Rental, Tutor, Club, Booking } from '../models/index.js';
import { ProviderProfile } from '../models/user.js';
import { Testimonial } from '../models/cms.js';
import { cleanStr, cleanNumber } from '../utils/validation.js';

const router = Router();
const RATE = 0.10;

const feedbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many feedback requests. Please try again shortly.' }
});

async function visible(extra = {}) {
  const ids = (await ProviderProfile.find({ status: 'approved' }).select('user')).map(p => p.user);
  return { ...extra, active: { $ne: false }, $or: [{ owner: null }, { owner: { $in: ids } }] };
}

router.get('/cities', async (req, res) => {
  res.json(await City.find().sort({ name: 1 }));
});

router.get('/cities/:id/options', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid city ID' });
  }
  const filter = await visible({ city: req.params.id });
  const [rentals, tutors, clubs] = await Promise.all(
    [Rental, Tutor, Club].map(m => m.find(filter)));
  res.json({ rentals, tutors, clubs });
});

router.post('/bookings', requireAuth, requireRole('traveler'), async (req, res) => {
  const { months, rental, tutor, club } = req.body ?? {};
  if (![1, 2, 3].includes(months))
    return res.status(400).json({ error: 'Choose 1 to 3 months' });

  const picks = [['rental', Rental, rental], ['tutor', Tutor, tutor], ['club', Club, club]];
  const items = await Promise.all(picks.map(async ([, Model, id]) =>
    mongoose.isValidObjectId(id) ? Model.findOne(await visible({ _id: id })) : null));

  if (items.some(i => !i) || new Set(items.map(i => String(i.city))).size > 1)
    return res.status(400).json({ error: 'Pick a rental, tutor and club from one city' });
  if (items.some(i => String(i.owner) === req.user.id))
    return res.status(400).json({ error: 'You cannot book your own listing' });

  const parts = items.map((i, n) => ({
    type: picks[n][0],
    item: i._id,
    provider: i.owner,
    title: i.title || i.name,
    monthlyPrice: i.monthlyPrice,
    status: i.owner ? 'pending' : 'accepted'
  }));

  const subtotal = parts.reduce((s, p) => s + p.monthlyPrice, 0) * months;
  const commission = Math.round(subtotal * RATE);
  const booking = await Booking.create({
    traveler: req.user.id, city: items[0].city, months, parts,
    commission, total: subtotal + commission
  });
  res.status(201).json(booking);
});

router.get('/bookings/mine', requireAuth, async (req, res) => {
  const [bookings, reviews] = await Promise.all([
    Booking.find({ traveler: req.user.id })
      .sort('-createdAt')
      .populate('city', 'name')
      .lean(),
    Testimonial.find({ traveler: req.user.id, booking: { $ne: null } })
      .select('booking rating headline quote published createdAt updatedAt')
      .lean()
  ]);

  const byBooking = new Map(reviews.map(r => [String(r.booking), r]));
  res.json(bookings.map(b => ({
    ...b,
    feedback: byBooking.get(String(b._id)) || null
  })));
});

router.get('/feedback/mine', requireAuth, requireRole('traveler'), async (req, res) => {
  res.json(await Testimonial.find({ traveler: req.user.id })
    .sort('-createdAt')
    .select('booking city serviceUsed rating headline quote published verifiedStay createdAt updatedAt')
    .lean());
});

router.post('/bookings/:id/feedback', requireAuth, requireRole('traveler'), feedbackLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid booking ID' });
  }
  const booking = await Booking.findOne({ _id: req.params.id, traveler: req.user.id })
    .populate('city', 'name')
    .lean();
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const existing = await Testimonial.findOne({ booking: booking._id, traveler: req.user.id }).lean();
  if (existing) {
    return res.status(409).json({ error: 'You have already submitted feedback for this booking. You can edit it instead.' });
  }

  const body = req.body ?? {};
  const rating = Math.round(cleanNumber(body.rating, { min: 1, max: 5, fallback: 0 }));
  const headline = cleanStr(body.headline, 140);
  const quote = cleanStr(body.quote, 1500);
  const authorRole = cleanStr(body.authorRole, 100);

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Please select a rating from 1 to 5 stars' });
  }
  if (!quote || quote.length < 15) {
    return res.status(400).json({ error: 'Please write at least 15 characters about your experience' });
  }

  const doc = await Testimonial.create({
    traveler: req.user.id,
    booking: booking._id,
    authorName: req.user.name || 'Traveler',
    authorRole,
    city: booking.city?.name || '',
    serviceUsed: `${booking.months || 1}-month stay bundle`,
    rating,
    headline,
    quote,
    verifiedStay: true,
    featured: false,
    published: false,
    source: 'traveler'
  });

  res.status(201).json({
    ok: true,
    feedback: doc,
    message: 'Thank you for your feedback! It will appear on the Testimonials page once approved by our team.'
  });
});

router.put('/bookings/:id/feedback', requireAuth, requireRole('traveler'), feedbackLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid booking ID' });
  }
  const existing = await Testimonial.findOne({ booking: req.params.id, traveler: req.user.id });
  if (!existing) return res.status(404).json({ error: 'Feedback not found for this booking' });

  const body = req.body ?? {};
  const rating = Math.round(cleanNumber(body.rating, { min: 1, max: 5, fallback: 0 }));
  const headline = cleanStr(body.headline, 140);
  const quote = cleanStr(body.quote, 1500);

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Please select a rating from 1 to 5 stars' });
  }
  if (!quote || quote.length < 15) {
    return res.status(400).json({ error: 'Please write at least 15 characters about your experience' });
  }

  existing.rating = rating;
  existing.headline = headline;
  existing.quote = quote;
  existing.published = false; // Re-review edited feedback before publishing live
  await existing.save();

  res.json({
    ok: true,
    feedback: existing,
    message: 'Your feedback was updated and sent for approval.'
  });
});

export default router;

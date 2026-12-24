import mongoose from 'mongoose';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Router } from 'express';
import { City, Rental, Tutor, Club, Booking } from '../models/index.js';
import { ProviderProfile } from '../models/user.js';

const router = Router();
const RATE = 0.10;
async function visible(extra = {}) {
  const ids = (await ProviderProfile.find({ status: 'approved' }).select('user')).map(p => p.user);
  return { ...extra, active: { $ne: false }, $or: [{ owner: null }, { owner: { $in: ids } }] };
}

router.get('/cities', async (req, res) => {
  res.json(await City.find());
});

router.get('/cities/:id/options', async (req, res) => {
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
  res.json(await Booking.find({ traveler: req.user.id })
    .sort('-createdAt').populate('city', 'name'));
});

export default router;
import { Router } from 'express';
import mongoose from 'mongoose';
import { Booking } from '../models/index.js';
import { ProviderProfile } from '../models/user.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/providers', async (req, res) => {
  const filter = ['pending', 'approved', 'rejected'].includes(req.query.status)
    ? { status: req.query.status } : {};
  res.json(await ProviderProfile.find(filter).sort('-createdAt').populate('user', 'name email'));
});

router.patch('/providers/:id', async (req, res) => {
  const { status } = req.body ?? {};
  if (!['approved', 'rejected', 'pending'].includes(status) || !mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ error: 'Bad request' });
  const p = await ProviderProfile.findByIdAndUpdate(req.params.id, { status }, { returnDocument: 'after' });
  p ? res.json(p) : res.status(404).json({ error: 'Provider not found' });
});

router.get('/stats', async (req, res) => {
  const [agg] = await Booking.aggregate([
    { $group: { _id: null, bookings: { $sum: 1 }, commission: { $sum: '$commission' }, volume: { $sum: '$total' } } }
  ]);
  res.json({
    bookings: agg?.bookings || 0,
    commission: agg?.commission || 0,
    volume: agg?.volume || 0,
    pendingProviders: await ProviderProfile.countDocuments({ status: 'pending' })
  });
});

export default router;
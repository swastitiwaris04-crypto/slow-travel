import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, ProviderProfile } from '../models/user.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const sign = u => jwt.sign(
  { id: u._id, name: u.name, roles: u.roles },
  process.env.JWT_SECRET,
  { expiresIn: '7d' });

const safe = u => ({ id: u._id, name: u.name, email: u.email, roles: u.roles });

async function saveProfile(userId, { phone, city, bio, services }) {
  return ProviderProfile.findOneAndUpdate(
    { user: userId },
    { phone, city, bio, services },
    { upsert: true, returnDocument : 'after', runValidators: true, setDefaultsOnInsert: true });
}

router.post('/register', async (req, res) => {
  const { name, email, password, accountType } = req.body ?? {};
  if (!name || !email || !password || !['traveler', 'provider'].includes(accountType))
    return res.status(400).json({ error: 'name, email, password and accountType required' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters' });

  try {
    const user = await User.create({
      name, email,
      passwordHash: await bcrypt.hash(password, 10),
      roles: [accountType]
    });
    let profile = null;
    if (accountType === 'provider') {
      const { services = [] } = req.body;
      if (!services.length)
        return res.status(400).json({ error: 'Choose at least one service' });
      profile = await saveProfile(user._id, req.body);
    }
    res.status(201).json({ token: sign(user), user: safe(user), profile });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: sign(user), user: safe(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Please log in' });
  const profile = await ProviderProfile.findOne({ user: user._id });
  res.json({ user: safe(user), profile });
});

// A traveler can later become a provider, or a provider can edit their details
router.post('/provider-profile', requireAuth, async (req, res) => {
  if (!req.body?.services?.length)
    return res.status(400).json({ error: 'Choose at least one service' });
  const user = await User.findById(req.user.id);
  if (!user.roles.includes('provider')) {
    user.roles.push('provider');
    await user.save();
  }
  const profile = await saveProfile(user._id, req.body);
  res.json({ token: sign(user), user: safe(user), profile });
});

export default router;
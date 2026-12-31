import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import {
  SiteContent,
  ServiceItem,
  BlogPost,
  JobOpening,
  JobApplication,
  Partner,
  Testimonial,
  FaqItem,
  Enquiry,
  MediaAsset
} from '../models/cms.js';
import {
  cleanStr,
  cleanUrl,
  isEmail,
  escapeRegex,
  cleanNumber
} from '../utils/validation.js';

const router = Router();

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please wait a few minutes and try again.' }
});

const VALID_PAGES = ['settings', 'home', 'about', 'contact', 'legal'];

router.get('/bootstrap', async (req, res) => {
  const docs = await SiteContent.find({ key: { $in: ['settings', 'home', 'contact'] } }).lean();
  const out = {};
  for (const d of docs) out[d.key] = d.data;
  res.json(out);
});

router.get('/pages/:key', async (req, res) => {
  const key = req.params.key;
  if (!VALID_PAGES.includes(key)) {
    return res.status(404).json({ error: 'Page not found' });
  }
  const doc = await SiteContent.findOne({ key }).lean();
  res.json(doc?.data || {});
});

router.get('/services', async (req, res) => {
  const filter = { published: true };
  if (req.query.category && ['accommodation', 'language', 'community', 'package', 'addon'].includes(req.query.category)) {
    filter.category = req.query.category;
  }
  if (req.query.featured === 'true') filter.featured = true;
  res.json(await ServiceItem.find(filter).sort({ order: 1, createdAt: -1 }).lean());
});

router.get('/blog', async (req, res) => {
  const filter = { published: true };
  if (req.query.category && ['article', 'news', 'guide', 'update'].includes(req.query.category)) {
    filter.category = req.query.category;
  }
  const q = cleanStr(req.query.q, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { excerpt: rx }, { content: rx }, { tags: rx }, { author: rx }];
  }
  if (req.query.featured === 'true') filter.featured = true;
  res.json(await BlogPost.find(filter).sort({ featured: -1, publishedAt: -1 }).lean());
});

router.get('/blog/:slug', async (req, res) => {
  const slug = cleanStr(req.params.slug, 160).toLowerCase();
  const post = await BlogPost.findOne({ slug, published: true }).lean();
  if (!post) return res.status(404).json({ error: 'Article not found' });
  const related = await BlogPost.find({ published: true, _id: { $ne: post._id } })
    .sort({ publishedAt: -1 }).limit(3).select('title slug category excerpt publishedAt readTime coverImage').lean();
  res.json({ post, related });
});

router.get('/careers', async (req, res) => {
  const filter = { published: true };
  if (req.query.type && ['full-time', 'part-time', 'internship', 'contract'].includes(req.query.type)) {
    filter.type = req.query.type;
  }
  res.json(await JobOpening.find(filter).sort({ createdAt: -1 }).lean());
});

router.post('/careers/:id/apply', formLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid job reference' });
  }
  const job = await JobOpening.findOne({ _id: req.params.id, published: true }).lean();
  if (!job) return res.status(404).json({ error: 'This position is no longer open' });

  const body = req.body ?? {};
  const applicantName = cleanStr(body.applicantName, 120);
  const email = cleanStr(body.email, 200).toLowerCase();
  const phone = cleanStr(body.phone, 40);
  const experience = cleanStr(body.experience, 120);
  const coverLetter = cleanStr(body.coverLetter, 4000);

  if (!applicantName || applicantName.length < 2) return res.status(400).json({ error: 'Please enter your full name' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
  if (!coverLetter || coverLetter.length < 20) return res.status(400).json({ error: 'Please write a short cover letter (at least 20 characters)' });

  let portfolioUrl = '';
  let resumeUrl = '';
  try {
    portfolioUrl = cleanUrl(body.portfolioUrl);
    resumeUrl = cleanUrl(body.resumeUrl);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const appDoc = await JobApplication.create({
    job: job._id,
    jobTitle: job.title,
    applicantName,
    email,
    phone,
    experience,
    portfolioUrl,
    resumeUrl,
    coverLetter,
    status: 'new'
  });

  res.status(201).json({ ok: true, id: appDoc._id, message: 'Application submitted successfully.' });
});

router.get('/partners', async (req, res) => {
  const filter = { published: true };
  if (req.query.type && ['client', 'partner', 'alliance', 'collaboration'].includes(req.query.type)) {
    filter.type = req.query.type;
  }
  if (req.query.featured === 'true') filter.featured = true;
  res.json(await Partner.find(filter).sort({ order: 1, createdAt: -1 }).lean());
});

router.get('/testimonials', async (req, res) => {
  const filter = { published: true };
  if (req.query.featured === 'true') filter.featured = true;
  const items = await Testimonial.find(filter).sort({ featured: -1, createdAt: -1 }).lean();
  const allPublished = await Testimonial.find({ published: true }).select('rating').lean();
  const count = allPublished.length;
  const avg = count ? Number((allPublished.reduce((s, t) => s + (t.rating || 5), 0) / count).toFixed(1)) : 0;
  const breakdown = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: allPublished.filter(t => Math.round(t.rating || 5) === star).length
  }));
  res.json({ items, summary: { count, average: avg, breakdown } });
});

router.post('/testimonials', formLimiter, async (req, res) => {
  const body = req.body ?? {};
  const authorName = cleanStr(body.authorName, 100);
  const authorRole = cleanStr(body.authorRole, 100);
  const city = cleanStr(body.city, 80);
  const serviceUsed = cleanStr(body.serviceUsed, 100);
  const headline = cleanStr(body.headline, 140);
  const quote = cleanStr(body.quote, 1500);
  const rating = Math.round(cleanNumber(body.rating, { min: 1, max: 5, fallback: 5 }));

  if (!authorName || authorName.length < 2) return res.status(400).json({ error: 'Please enter your name' });
  if (!quote || quote.length < 15) return res.status(400).json({ error: 'Please share at least 15 characters about your experience' });

  await Testimonial.create({
    authorName,
    authorRole,
    city,
    serviceUsed,
    headline,
    quote,
    rating,
    featured: false,
    published: false,
    source: 'submitted'
  });

  res.status(201).json({ ok: true, message: 'Thank you! Your review has been submitted and will appear once approved by our team.' });
});

router.get('/faqs', async (req, res) => {
  const filter = { published: true };
  if (req.query.category && ['General', 'Booking & Pricing', 'Hosts & Services', 'Community & Safety', 'Support'].includes(req.query.category)) {
    filter.category = req.query.category;
  }
  const q = cleanStr(req.query.q, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ question: rx }, { answer: rx }, { category: rx }];
  }
  if (req.query.featured === 'true') filter.featured = true;
  res.json(await FaqItem.find(filter).sort({ order: 1, createdAt: 1 }).lean());
});

router.post('/contact', formLimiter, async (req, res) => {
  const body = req.body ?? {};
  const name = cleanStr(body.name, 120);
  const email = cleanStr(body.email, 200).toLowerCase();
  const phone = cleanStr(body.phone, 40);
  const subject = cleanStr(body.subject, 160);
  const message = cleanStr(body.message, 3000);

  if (!name || name.length < 2) return res.status(400).json({ error: 'Please enter your name' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
  if (!subject || subject.length < 3) return res.status(400).json({ error: 'Please enter a subject' });
  if (!message || message.length < 10) return res.status(400).json({ error: 'Please write a message (at least 10 characters)' });

  const enquiry = await Enquiry.create({ name, email, phone, subject, message, status: 'new' });
  res.status(201).json({ ok: true, id: enquiry._id, message: 'Thank you for reaching out. Our team will respond soon.' });
});

router.get('/media', async (req, res) => {
  res.json(await MediaAsset.find().sort({ createdAt: -1 }).limit(100).select('title altText kind url createdAt').lean());
});

export default router;

import { Router } from 'express';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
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
  MediaAsset,
  AuditLog
} from '../models/cms.js';
import { City, Booking } from '../models/index.js';
import { User, ProviderProfile } from '../models/user.js';
import { requireAuth, requireAnyRole, ADMIN_ROLES } from '../middleware/auth.js';
import {
  cleanStr,
  cleanStrArray,
  cleanUrl,
  cleanNumber,
  cleanBool,
  toSlug,
  isValidSlug
} from '../utils/validation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

const router = Router();
router.use(requireAuth, requireAnyRole(...ADMIN_ROLES));

const VALID_PAGES = ['settings', 'home', 'about', 'contact', 'legal'];
const ALL_ROLES = ['traveler', 'provider', 'admin', 'editor', 'hr', 'support'];

async function audit(req, action, resource, resourceId, summary) {
  try {
    await AuditLog.create({
      actor: req.user?.id,
      actorName: req.user?.name || 'Admin',
      action,
      resource,
      resourceId: String(resourceId || ''),
      summary: cleanStr(summary, 240)
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

// --- Overview ---
router.get('/overview', async (req, res) => {
  const [
    services, posts, jobs, applications, newApplications,
    partners, testimonials, pendingTestimonials, faqs, enquiries,
    newEnquiries, media, cities, pendingProviders, agg
  ] = await Promise.all([
    ServiceItem.countDocuments(),
    BlogPost.countDocuments(),
    JobOpening.countDocuments(),
    JobApplication.countDocuments(),
    JobApplication.countDocuments({ status: 'new' }),
    Partner.countDocuments(),
    Testimonial.countDocuments(),
    Testimonial.countDocuments({ published: false }),
    FaqItem.countDocuments(),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    MediaAsset.countDocuments(),
    City.countDocuments(),
    ProviderProfile.countDocuments({ status: 'pending' }),
    Booking.aggregate([
      { $group: { _id: null, bookings: { $sum: 1 }, commission: { $sum: '$commission' }, volume: { $sum: '$total' } } }
    ])
  ]);

  res.json({
    counts: {
      services, posts, jobs, applications, newApplications,
      partners, testimonials, pendingTestimonials, faqs,
      enquiries, newEnquiries, media, cities, pendingProviders
    },
    bookings: agg[0]?.bookings || 0,
    commission: agg[0]?.commission || 0,
    volume: agg[0]?.volume || 0
  });
});

// --- Site Content / Pages (admin, editor) ---
function sanitizeUrlFieldsDeep(obj) {
  if (Array.isArray(obj)) return obj.map(sanitizeUrlFieldsDeep);
  if (!obj || typeof obj !== 'object') {
    return typeof obj === 'string' ? cleanStr(obj, 6000) : obj;
  }
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/(url|image|video|logo|avatar)$/i.test(k) && typeof v === 'string') {
      out[k] = cleanUrl(v);
    } else if (typeof v === 'string') {
      out[k] = cleanStr(v, 6000);
    } else if (Array.isArray(v) || (v && typeof v === 'object')) {
      out[k] = sanitizeUrlFieldsDeep(v);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

router.get('/pages/:key', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!VALID_PAGES.includes(req.params.key)) return res.status(404).json({ error: 'Unknown page key' });
  const doc = await SiteContent.findOne({ key: req.params.key }).lean();
  res.json({ key: req.params.key, data: doc?.data || {}, updatedAt: doc?.updatedAt });
});

router.put('/pages/:key', requireAnyRole('admin', 'editor'), async (req, res) => {
  const key = req.params.key;
  if (!VALID_PAGES.includes(key)) return res.status(404).json({ error: 'Unknown page key' });
  if (!req.body || typeof req.body.data !== 'object' || Array.isArray(req.body.data)) {
    return res.status(400).json({ error: 'Page data object is required' });
  }

  let sanitized;
  try {
    sanitized = sanitizeUrlFieldsDeep(req.body.data);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const doc = await SiteContent.findOneAndUpdate(
    { key },
    { data: sanitized, updatedBy: req.user.id },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await audit(req, 'update', 'page', key, `Updated "${key}" page content`);
  res.json({ key, data: doc.data, updatedAt: doc.updatedAt });
});

// --- Services / Products (admin, editor) ---
const SERVICE_CATS = ['accommodation', 'language', 'community', 'package', 'addon'];
const BILLING = ['month', 'session', 'stay', 'one-time'];

function parseService(body, existing = null) {
  const title = cleanStr(body.title ?? existing?.title, 140);
  if (!title) throw new Error('Service title is required');
  const slugInput = body.slug ? toSlug(body.slug) : (existing?.slug || toSlug(title));
  if (!isValidSlug(slugInput)) throw new Error('Invalid slug');
  const category = SERVICE_CATS.includes(body.category) ? body.category : (existing?.category || 'package');
  const billingPeriod = BILLING.includes(body.billingPeriod) ? body.billingPeriod : (existing?.billingPeriod || 'month');
  return {
    title,
    slug: slugInput,
    category,
    summary: cleanStr(body.summary ?? existing?.summary, 400),
    description: cleanStr(body.description ?? existing?.description, 4000),
    price: cleanNumber(body.price ?? existing?.price, { min: 0, max: 10000000, fallback: 0 }),
    billingPeriod,
    features: body.features !== undefined ? cleanStrArray(body.features, 20, 140) : (existing?.features || []),
    badge: cleanStr(body.badge ?? existing?.badge, 40),
    imageUrl: body.imageUrl !== undefined ? cleanUrl(body.imageUrl) : (existing?.imageUrl || ''),
    videoUrl: body.videoUrl !== undefined ? cleanUrl(body.videoUrl) : (existing?.videoUrl || ''),
    featured: body.featured !== undefined ? cleanBool(body.featured) : (existing?.featured ?? false),
    published: body.published !== undefined ? cleanBool(body.published, true) : (existing?.published ?? true),
    order: cleanNumber(body.order ?? existing?.order, { min: 0, max: 9999, fallback: 0 })
  };
}

router.get('/services', requireAnyRole('admin', 'editor'), async (req, res) => {
  res.json(await ServiceItem.find().sort({ order: 1, createdAt: -1 }).lean());
});

router.post('/services', requireAnyRole('admin', 'editor'), async (req, res) => {
  try {
    const payload = parseService(req.body ?? {});
    const doc = await ServiceItem.create(payload);
    await audit(req, 'create', 'service', doc._id, `Created service "${doc.title}"`);
    res.status(201).json(doc);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'A service with this slug already exists' });
    res.status(400).json({ error: err.message });
  }
});

router.put('/services/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const existing = await ServiceItem.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Service not found' });
  try {
    const payload = parseService(req.body ?? {}, existing);
    Object.assign(existing, payload);
    await existing.save();
    await audit(req, 'update', 'service', existing._id, `Updated service "${existing.title}"`);
    res.json(existing);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'A service with this slug already exists' });
    res.status(400).json({ error: err.message });
  }
});

router.delete('/services/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await ServiceItem.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Service not found' });
  await audit(req, 'delete', 'service', doc._id, `Deleted service "${doc.title}"`);
  res.json({ ok: true });
});

// --- Blog / Insights (admin, editor) ---
const BLOG_CATS = ['article', 'news', 'guide', 'update'];

function parsePost(body, existing = null) {
  const title = cleanStr(body.title ?? existing?.title, 180);
  const content = cleanStr(body.content ?? existing?.content, 30000);
  if (!title) throw new Error('Article title is required');
  if (!content) throw new Error('Article content is required');
  const slugInput = body.slug ? toSlug(body.slug) : (existing?.slug || toSlug(title));
  const category = BLOG_CATS.includes(body.category) ? body.category : (existing?.category || 'article');
  return {
    title,
    slug: slugInput,
    category,
    excerpt: cleanStr(body.excerpt ?? existing?.excerpt, 500),
    content,
    author: cleanStr(body.author ?? existing?.author, 100) || 'Slow-Travel Team',
    coverImage: body.coverImage !== undefined ? cleanUrl(body.coverImage) : (existing?.coverImage || ''),
    videoUrl: body.videoUrl !== undefined ? cleanUrl(body.videoUrl) : (existing?.videoUrl || ''),
    tags: body.tags !== undefined ? cleanStrArray(body.tags, 12, 40) : (existing?.tags || []),
    readTime: cleanStr(body.readTime ?? existing?.readTime, 40) || '4 min read',
    featured: body.featured !== undefined ? cleanBool(body.featured) : (existing?.featured ?? false),
    published: body.published !== undefined ? cleanBool(body.published, true) : (existing?.published ?? true),
    publishedAt: body.publishedAt ? new Date(body.publishedAt) : (existing?.publishedAt || new Date())
  };
}

router.get('/blog', requireAnyRole('admin', 'editor'), async (req, res) => {
  res.json(await BlogPost.find().sort({ publishedAt: -1, createdAt: -1 }).lean());
});

router.post('/blog', requireAnyRole('admin', 'editor'), async (req, res) => {
  try {
    const payload = parsePost(req.body ?? {});
    const doc = await BlogPost.create(payload);
    await audit(req, 'create', 'blog', doc._id, `Created post "${doc.title}"`);
    res.status(201).json(doc);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'An article with this slug already exists' });
    res.status(400).json({ error: err.message });
  }
});

router.put('/blog/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const existing = await BlogPost.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Article not found' });
  try {
    const payload = parsePost(req.body ?? {}, existing);
    Object.assign(existing, payload);
    await existing.save();
    await audit(req, 'update', 'blog', existing._id, `Updated post "${existing.title}"`);
    res.json(existing);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'An article with this slug already exists' });
    res.status(400).json({ error: err.message });
  }
});

router.delete('/blog/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await BlogPost.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Article not found' });
  await audit(req, 'delete', 'blog', doc._id, `Deleted post "${doc.title}"`);
  res.json({ ok: true });
});

// --- Careers (admin, hr) ---
const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract'];
const WORK_MODES = ['remote', 'hybrid', 'onsite'];

function parseJob(body, existing = null) {
  const title = cleanStr(body.title ?? existing?.title, 160);
  if (!title) throw new Error('Job title is required');
  return {
    title,
    department: cleanStr(body.department ?? existing?.department, 100) || 'Operations',
    location: cleanStr(body.location ?? existing?.location, 120) || 'Remote',
    type: JOB_TYPES.includes(body.type) ? body.type : (existing?.type || 'full-time'),
    workMode: WORK_MODES.includes(body.workMode) ? body.workMode : (existing?.workMode || 'remote'),
    compensation: cleanStr(body.compensation ?? existing?.compensation, 120),
    summary: cleanStr(body.summary ?? existing?.summary, 1000),
    responsibilities: body.responsibilities !== undefined ? cleanStrArray(body.responsibilities, 20, 220) : (existing?.responsibilities || []),
    requirements: body.requirements !== undefined ? cleanStrArray(body.requirements, 20, 220) : (existing?.requirements || []),
    deadline: cleanStr(body.deadline ?? existing?.deadline, 40),
    published: body.published !== undefined ? cleanBool(body.published, true) : (existing?.published ?? true)
  };
}

router.get('/careers', requireAnyRole('admin', 'hr'), async (req, res) => {
  res.json(await JobOpening.find().sort({ createdAt: -1 }).lean());
});

router.post('/careers', requireAnyRole('admin', 'hr'), async (req, res) => {
  try {
    const doc = await JobOpening.create(parseJob(req.body ?? {}));
    await audit(req, 'create', 'career', doc._id, `Posted job "${doc.title}"`);
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/careers/:id', requireAnyRole('admin', 'hr'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const existing = await JobOpening.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Job opening not found' });
  try {
    Object.assign(existing, parseJob(req.body ?? {}, existing));
    await existing.save();
    await audit(req, 'update', 'career', existing._id, `Updated job "${existing.title}"`);
    res.json(existing);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/careers/:id', requireAnyRole('admin', 'hr'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await JobOpening.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Job opening not found' });
  await audit(req, 'delete', 'career', doc._id, `Deleted job "${doc.title}"`);
  res.json({ ok: true });
});

// --- Job Applications (admin, hr) ---
const APP_STATUSES = ['new', 'reviewing', 'shortlisted', 'rejected', 'hired'];

router.get('/applications', requireAnyRole('admin', 'hr'), async (req, res) => {
  const filter = APP_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await JobApplication.find(filter).sort({ createdAt: -1 }).lean());
});

router.patch('/applications/:id', requireAnyRole('admin', 'hr'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const update = {};
  if (APP_STATUSES.includes(req.body?.status)) update.status = req.body.status;
  if (typeof req.body?.notes === 'string') update.notes = cleanStr(req.body.notes, 2000);
  const doc = await JobApplication.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' });
  if (!doc) return res.status(404).json({ error: 'Application not found' });
  await audit(req, 'update', 'application', doc._id, `Updated application from "${doc.applicantName}" -> ${doc.status}`);
  res.json(doc);
});

router.delete('/applications/:id', requireAnyRole('admin', 'hr'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await JobApplication.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Application not found' });
  await audit(req, 'delete', 'application', doc._id, `Deleted application from "${doc.applicantName}"`);
  res.json({ ok: true });
});

// --- Partners / Clients (admin, editor) ---
const PARTNER_TYPES = ['client', 'partner', 'alliance', 'collaboration'];

function parsePartner(body, existing = null) {
  const name = cleanStr(body.name ?? existing?.name, 120);
  if (!name) throw new Error('Partner or client name is required');
  return {
    name,
    type: PARTNER_TYPES.includes(body.type) ? body.type : (existing?.type || 'partner'),
    logoUrl: body.logoUrl !== undefined ? cleanUrl(body.logoUrl) : (existing?.logoUrl || ''),
    websiteUrl: body.websiteUrl !== undefined ? cleanUrl(body.websiteUrl) : (existing?.websiteUrl || ''),
    description: cleanStr(body.description ?? existing?.description, 800),
    highlight: cleanStr(body.highlight ?? existing?.highlight, 100),
    featured: body.featured !== undefined ? cleanBool(body.featured) : (existing?.featured ?? false),
    published: body.published !== undefined ? cleanBool(body.published, true) : (existing?.published ?? true),
    order: cleanNumber(body.order ?? existing?.order, { min: 0, max: 9999, fallback: 0 })
  };
}

router.get('/partners', requireAnyRole('admin', 'editor'), async (req, res) => {
  res.json(await Partner.find().sort({ order: 1, createdAt: -1 }).lean());
});

router.post('/partners', requireAnyRole('admin', 'editor'), async (req, res) => {
  try {
    const doc = await Partner.create(parsePartner(req.body ?? {}));
    await audit(req, 'create', 'partner', doc._id, `Added partner "${doc.name}"`);
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/partners/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const existing = await Partner.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Partner not found' });
  try {
    Object.assign(existing, parsePartner(req.body ?? {}, existing));
    await existing.save();
    await audit(req, 'update', 'partner', existing._id, `Updated partner "${existing.name}"`);
    res.json(existing);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/partners/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await Partner.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Partner not found' });
  await audit(req, 'delete', 'partner', doc._id, `Deleted partner "${doc.name}"`);
  res.json({ ok: true });
});

// --- Testimonials / Reviews (admin, editor, support) ---
function parseTestimonial(body, existing = null) {
  const authorName = cleanStr(body.authorName ?? existing?.authorName, 100);
  const quote = cleanStr(body.quote ?? existing?.quote, 2000);
  if (!authorName) throw new Error('Reviewer name is required');
  if (!quote) throw new Error('Review text is required');
  return {
    authorName,
    authorRole: cleanStr(body.authorRole ?? existing?.authorRole, 100),
    city: cleanStr(body.city ?? existing?.city, 80),
    serviceUsed: cleanStr(body.serviceUsed ?? existing?.serviceUsed, 100),
    rating: Math.round(cleanNumber(body.rating ?? existing?.rating, { min: 1, max: 5, fallback: 5 })),
    headline: cleanStr(body.headline ?? existing?.headline, 140),
    quote,
    avatarUrl: body.avatarUrl !== undefined ? cleanUrl(body.avatarUrl) : (existing?.avatarUrl || ''),
    featured: body.featured !== undefined ? cleanBool(body.featured) : (existing?.featured ?? false),
    published: body.published !== undefined ? cleanBool(body.published, true) : (existing?.published ?? true)
  };
}

router.get('/testimonials', requireAnyRole('admin', 'editor', 'support'), async (req, res) => {
  res.json(await Testimonial.find().sort({ published: 1, featured: -1, createdAt: -1 }).lean());
});

router.post('/testimonials', requireAnyRole('admin', 'editor', 'support'), async (req, res) => {
  try {
    const doc = await Testimonial.create({ ...parseTestimonial(req.body ?? {}), source: 'admin' });
    await audit(req, 'create', 'testimonial', doc._id, `Added testimonial from "${doc.authorName}"`);
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/testimonials/:id', requireAnyRole('admin', 'editor', 'support'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const existing = await Testimonial.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Testimonial not found' });
  try {
    Object.assign(existing, parseTestimonial(req.body ?? {}, existing));
    await existing.save();
    await audit(req, 'update', 'testimonial', existing._id, `Updated testimonial from "${existing.authorName}"`);
    res.json(existing);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/testimonials/:id', requireAnyRole('admin', 'editor', 'support'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await Testimonial.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Testimonial not found' });
  await audit(req, 'delete', 'testimonial', doc._id, `Deleted testimonial from "${doc.authorName}"`);
  res.json({ ok: true });
});

// --- FAQs (admin, editor) ---
const FAQ_CATS = ['General', 'Booking & Pricing', 'Hosts & Services', 'Community & Safety', 'Support'];

function parseFaq(body, existing = null) {
  const question = cleanStr(body.question ?? existing?.question, 300);
  const answer = cleanStr(body.answer ?? existing?.answer, 3000);
  if (!question) throw new Error('Question is required');
  if (!answer) throw new Error('Answer is required');
  return {
    category: FAQ_CATS.includes(body.category) ? body.category : (existing?.category || 'General'),
    question,
    answer,
    featured: body.featured !== undefined ? cleanBool(body.featured) : (existing?.featured ?? false),
    published: body.published !== undefined ? cleanBool(body.published, true) : (existing?.published ?? true),
    order: cleanNumber(body.order ?? existing?.order, { min: 0, max: 9999, fallback: 0 })
  };
}

router.get('/faqs', requireAnyRole('admin', 'editor'), async (req, res) => {
  res.json(await FaqItem.find().sort({ order: 1, createdAt: 1 }).lean());
});

router.post('/faqs', requireAnyRole('admin', 'editor'), async (req, res) => {
  try {
    const doc = await FaqItem.create(parseFaq(req.body ?? {}));
    await audit(req, 'create', 'faq', doc._id, `Added FAQ "${doc.question.slice(0, 50)}"`);
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/faqs/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const existing = await FaqItem.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'FAQ not found' });
  try {
    Object.assign(existing, parseFaq(req.body ?? {}, existing));
    await existing.save();
    await audit(req, 'update', 'faq', existing._id, `Updated FAQ "${existing.question.slice(0, 50)}"`);
    res.json(existing);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/faqs/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await FaqItem.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'FAQ not found' });
  await audit(req, 'delete', 'faq', doc._id, `Deleted FAQ "${doc.question.slice(0, 50)}"`);
  res.json({ ok: true });
});

// --- Enquiries (admin, support) ---
const ENQ_STATUSES = ['new', 'in-progress', 'resolved', 'archived'];

router.get('/enquiries', requireAnyRole('admin', 'support'), async (req, res) => {
  const filter = ENQ_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await Enquiry.find(filter).sort({ createdAt: -1 }).lean());
});

router.patch('/enquiries/:id', requireAnyRole('admin', 'support'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const update = {};
  if (ENQ_STATUSES.includes(req.body?.status)) update.status = req.body.status;
  if (typeof req.body?.notes === 'string') update.notes = cleanStr(req.body.notes, 2000);
  const doc = await Enquiry.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' });
  if (!doc) return res.status(404).json({ error: 'Enquiry not found' });
  await audit(req, 'update', 'enquiry', doc._id, `Updated enquiry from "${doc.name}" -> ${doc.status}`);
  res.json(doc);
});

router.delete('/enquiries/:id', requireAnyRole('admin', 'support'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await Enquiry.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Enquiry not found' });
  await audit(req, 'delete', 'enquiry', doc._id, `Deleted enquiry from "${doc.name}"`);
  res.json({ ok: true });
});

// --- Media Library (admin, editor) ---
const ALLOWED_MIME = {
  'image/jpeg': { ext: '.jpg', kind: 'image', maxBytes: 5 * 1024 * 1024 },
  'image/png': { ext: '.png', kind: 'image', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { ext: '.webp', kind: 'image', maxBytes: 5 * 1024 * 1024 },
  'image/gif': { ext: '.gif', kind: 'image', maxBytes: 5 * 1024 * 1024 },
  'video/mp4': { ext: '.mp4', kind: 'video', maxBytes: 10 * 1024 * 1024 },
  'video/webm': { ext: '.webm', kind: 'video', maxBytes: 10 * 1024 * 1024 }
};

function matchesMagicBytes(buf, mime) {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (mime === 'image/gif') return buf.slice(0, 4).toString('ascii') === 'GIF8';
  if (mime === 'image/webp') return buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
  if (mime === 'video/mp4') return buf.slice(4, 8).toString('ascii') === 'ftyp';
  if (mime === 'video/webm') return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  return false;
}

router.get('/media', requireAnyRole('admin', 'editor'), async (req, res) => {
  res.json(await MediaAsset.find().sort({ createdAt: -1 }).lean());
});

router.post('/media/url', requireAnyRole('admin', 'editor'), async (req, res) => {
  const title = cleanStr(req.body?.title, 120);
  const altText = cleanStr(req.body?.altText, 240);
  const kind = req.body?.kind === 'video' ? 'video' : 'image';
  if (!title) return res.status(400).json({ error: 'Title is required' });
  let url;
  try {
    url = cleanUrl(req.body?.url);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  if (!url) return res.status(400).json({ error: 'Media URL is required' });

  const doc = await MediaAsset.create({
    title, altText, kind, url, source: 'external', uploadedBy: req.user.id
  });
  await audit(req, 'create', 'media', doc._id, `Added media URL "${doc.title}"`);
  res.status(201).json(doc);
});

router.post('/media/upload', requireAnyRole('admin', 'editor'), express.json({ limit: '15mb' }), async (req, res) => {
  const { title, altText, dataUrl } = req.body ?? {};
  const cleanTitle = cleanStr(title, 120) || 'Uploaded media';
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return res.status(400).json({ error: 'Please select a valid image or video file' });
  }

  const match = /^data:([a-z0-9/+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
  if (!match) return res.status(400).json({ error: 'Invalid file encoding' });

  const mime = match[1].toLowerCase();
  const meta = ALLOWED_MIME[mime];
  if (!meta) return res.status(400).json({ error: 'Allowed formats: JPG, PNG, WebP, GIF, MP4, WebM' });

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > meta.maxBytes) {
    return res.status(400).json({ error: `File is too large (max ${Math.round(meta.maxBytes / (1024 * 1024))} MB)` });
  }
  if (!matchesMagicBytes(buffer, mime)) {
    return res.status(400).json({ error: 'File content does not match the declared file type' });
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${meta.ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, buffer);

  const doc = await MediaAsset.create({
    title: cleanTitle,
    altText: cleanStr(altText, 240),
    kind: meta.kind,
    url: `/uploads/${filename}`,
    filename,
    mimeType: mime,
    size: buffer.length,
    source: 'upload',
    uploadedBy: req.user.id
  });
  await audit(req, 'upload', 'media', doc._id, `Uploaded ${meta.kind} "${doc.title}"`);
  res.status(201).json(doc);
});

router.delete('/media/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await MediaAsset.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Media asset not found' });
  if (doc.source === 'upload' && doc.filename) {
    const safeName = path.basename(doc.filename);
    await fs.unlink(path.join(UPLOADS_DIR, safeName)).catch(() => {});
  }
  await audit(req, 'delete', 'media', doc._id, `Deleted media "${doc.title}"`);
  res.json({ ok: true });
});

// --- Cities Manager (admin, editor) ---
router.get('/cities', requireAnyRole('admin', 'editor'), async (req, res) => {
  res.json(await City.find().sort({ name: 1 }).lean());
});

router.post('/cities', requireAnyRole('admin', 'editor'), async (req, res) => {
  const name = cleanStr(req.body?.name, 80);
  const country = cleanStr(req.body?.country, 80) || 'India';
  if (!name) return res.status(400).json({ error: 'City name is required' });
  const doc = await City.create({ name, country });
  await audit(req, 'create', 'city', doc._id, `Added city "${name}"`);
  res.status(201).json(doc);
});

router.delete('/cities/:id', requireAnyRole('admin', 'editor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const doc = await City.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'City not found' });
  await audit(req, 'delete', 'city', doc._id, `Deleted city "${doc.name}"`);
  res.json({ ok: true });
});

// --- Role Management (Super Admin only) ---
router.get('/users', requireAnyRole('admin'), async (req, res) => {
  res.json(await User.find().select('name email roles createdAt').sort({ createdAt: -1 }).lean());
});

router.patch('/users/:id/roles', requireAnyRole('admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  const rawRoles = Array.isArray(req.body?.roles) ? req.body.roles : [];
  const roles = [...new Set(rawRoles.filter(r => ALL_ROLES.includes(r)))];
  if (!roles.length) return res.status(400).json({ error: 'User must have at least one valid role' });
  if (String(req.params.id) === String(req.user.id) && !roles.includes('admin')) {
    return res.status(400).json({ error: 'You cannot remove your own Super Admin role' });
  }
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { roles },
    { returnDocument: 'after', select: 'name email roles createdAt' }
  );
  if (!user) return res.status(404).json({ error: 'User not found' });
  await audit(req, 'roles', 'user', user._id, `Set roles for ${user.email}: ${roles.join(', ')}`);
  res.json(user);
});

// --- Audit Log (Super Admin only) ---
router.get('/audit', requireAnyRole('admin'), async (req, res) => {
  res.json(await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean());
});

export default router;

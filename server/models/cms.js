import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const SiteContent = model('SiteContent', new Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    enum: ['settings', 'home', 'about', 'contact', 'legal']
  },
  data: { type: Schema.Types.Mixed, default: {} },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true }));

export const ServiceItem = model('ServiceItem', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  category: {
    type: String,
    enum: ['accommodation', 'language', 'community', 'package', 'addon'],
    default: 'package'
  },
  summary: { type: String, default: '' },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  billingPeriod: {
    type: String,
    enum: ['month', 'session', 'stay', 'one-time'],
    default: 'month'
  },
  features: { type: [String], default: [] },
  badge: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  videoUrl: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true }));

export const BlogPost = model('BlogPost', new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  category: {
    type: String,
    enum: ['article', 'news', 'guide', 'update'],
    default: 'article'
  },
  excerpt: { type: String, default: '' },
  content: { type: String, required: true },
  author: { type: String, default: 'Slow-Travel Team' },
  coverImage: { type: String, default: '' },
  videoUrl: { type: String, default: '' },
  tags: { type: [String], default: [] },
  readTime: { type: String, default: '4 min read' },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  publishedAt: { type: Date, default: Date.now }
}, { timestamps: true }));

export const JobOpening = model('JobOpening', new Schema({
  title: { type: String, required: true, trim: true },
  department: { type: String, default: 'Operations' },
  location: { type: String, default: 'Remote / India' },
  type: {
    type: String,
    enum: ['full-time', 'part-time', 'internship', 'contract'],
    default: 'full-time'
  },
  workMode: {
    type: String,
    enum: ['remote', 'hybrid', 'onsite'],
    default: 'remote'
  },
  compensation: { type: String, default: '' },
  summary: { type: String, default: '' },
  responsibilities: { type: [String], default: [] },
  requirements: { type: [String], default: [] },
  deadline: { type: String, default: '' },
  published: { type: Boolean, default: true }
}, { timestamps: true }));

export const JobApplication = model('JobApplication', new Schema({
  job: { type: Schema.Types.ObjectId, ref: 'JobOpening', required: true },
  jobTitle: { type: String, required: true },
  applicantName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, default: '' },
  experience: { type: String, default: '' },
  portfolioUrl: { type: String, default: '' },
  resumeUrl: { type: String, default: '' },
  coverLetter: { type: String, required: true },
  status: {
    type: String,
    enum: ['new', 'reviewing', 'shortlisted', 'rejected', 'hired'],
    default: 'new'
  },
  notes: { type: String, default: '' }
}, { timestamps: true }));

export const Partner = model('Partner', new Schema({
  name: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['client', 'partner', 'alliance', 'collaboration'],
    default: 'partner'
  },
  logoUrl: { type: String, default: '' },
  websiteUrl: { type: String, default: '' },
  description: { type: String, default: '' },
  highlight: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true }));

export const Testimonial = model('Testimonial', new Schema({
  traveler: { type: Schema.Types.ObjectId, ref: 'User' },
  booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
  authorName: { type: String, required: true, trim: true },
  authorRole: { type: String, default: '' },
  city: { type: String, default: '' },
  serviceUsed: { type: String, default: '' },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  headline: { type: String, default: '' },
  quote: { type: String, required: true },
  avatarUrl: { type: String, default: '' },
  verifiedStay: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  source: { type: String, enum: ['admin', 'submitted', 'traveler'], default: 'admin' }
}, { timestamps: true }));

export const FaqItem = model('FaqItem', new Schema({
  category: {
    type: String,
    enum: ['General', 'Booking & Pricing', 'Hosts & Services', 'Community & Safety', 'Support'],
    default: 'General'
  },
  question: { type: String, required: true, trim: true },
  answer: { type: String, required: true },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true }));

export const Enquiry = model('Enquiry', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, default: '' },
  subject: { type: String, required: true, trim: true },
  message: { type: String, required: true },
  status: {
    type: String,
    enum: ['new', 'in-progress', 'resolved', 'archived'],
    default: 'new'
  },
  notes: { type: String, default: '' }
}, { timestamps: true }));

export const MediaAsset = model('MediaAsset', new Schema({
  title: { type: String, required: true, trim: true },
  altText: { type: String, default: '' },
  kind: { type: String, enum: ['image', 'video'], default: 'image' },
  url: { type: String, required: true },
  filename: { type: String, default: '' },
  mimeType: { type: String, default: '' },
  size: { type: Number, default: 0 },
  source: { type: String, enum: ['upload', 'external'], default: 'external' },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true }));

export const AuditLog = model('AuditLog', new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, default: 'System' },
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: { type: String, default: '' },
  summary: { type: String, default: '' }
}, { timestamps: true }));

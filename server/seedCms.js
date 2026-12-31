import 'dotenv/config';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import {
  SiteContent,
  ServiceItem,
  BlogPost,
  JobOpening,
  Partner,
  Testimonial,
  FaqItem
} from './models/cms.js';

export const DEFAULT_SITE_CONTENT = {
  settings: {
    brandName: 'Slow-Travel',
    siteTitle: 'Slow-Travel Planner',
    tagline: 'Stay one to three months. One home, one tutor, one community.',
    footerNote: '© 2026 Slow-Travel Planner. Live like a local.',
    supportEmail: 'hello@slowtravel.example',
    supportPhone: '+91 80 4123 5678',
    logoUrl: '',
    socialLinks: [
      { label: 'Instagram', url: 'https://instagram.com' },
      { label: 'Facebook', url: 'https://facebook.com' },
      { label: 'X', url: 'https://x.com' },
      { label: 'YouTube', url: 'https://youtube.com' }
    ],
    announcementBar: ''
  },
  home: {
    heroTitle: 'Explore your place to stay',
    heroSubtitle: 'Live in a city for one to three months with one vetted home, one local language tutor, and one community club.',
    heroTagline: 'We provide a variety of the best lodging, lessons and clubs for a longer stay.',
    heroSubtagline: "Don't worry about the quality of the service.",
    heroCtaLabel: 'Plan my stay',
    heroMediaUrl: '',
    heroVideoUrl: '',
    visionEyebrow: 'Our vision',
    visionHeading: "Don't just visit. Live there for a while.",
    visionBody: 'Slow-Travel Planner is built for meaningful 1 to 3 month stays. Instead of juggling fragmented listings and tourist checklists, you build one trusted bundle with local hosts.',
    visionBody2: 'See one transparent price, send one request, and track every host approval from your dashboard.',
    usps: [
      { title: 'Verified local hosts', description: 'Every home owner, tutor, and club organiser is manually reviewed before appearing live.' },
      { title: 'One transparent price', description: 'Monthly rates multiplied by your stay plus a flat 10% bundle fee. No hidden surprises.' },
      { title: 'One calm request', description: 'Bundle housing, language learning, and community together and follow every reply in one place.' }
    ],
    offeringsEyebrow: 'What we offer',
    offeringsHeading: 'Three things that make a place feel like home',
    offerings: [
      { title: 'A place to stay', description: 'Studios, homestays, and apartments hosted by locals who know their neighbourhood.' },
      { title: 'A language to learn', description: 'Group classes or private tutors so everyday conversations come naturally.' },
      { title: 'A community to join', description: 'Walking, cooking, and photography clubs filled with people who already live nearby.' }
    ],
    stepsEyebrow: 'How it works',
    stepsHeading: 'Three calm steps',
    steps: [
      { title: 'Pick a city', description: 'Choose where you want to live and stay for one, two, or three months.' },
      { title: 'Build your bundle', description: 'Combine one home, one language tutor, and one community club at one price.' },
      { title: 'Request and settle in', description: 'Hosts confirm their own part. Follow every update inside My bookings.' }
    ],
    destinationsEyebrow: 'Places',
    destinationsHeading: 'Popular destinations',
    destinations: [
      { name: 'Goa', tone: '#6b5344', imageUrl: '', subtitle: 'Coastal calm & Konkani culture' },
      { name: 'Jaipur', tone: '#8a5340', imageUrl: '', subtitle: 'Heritage courtyards & crafts' },
      { name: 'Pondicherry', tone: '#3e6670', imageUrl: '', subtitle: 'French quarters by the sea' },
      { name: 'The hills', tone: '#3d5648', imageUrl: '', subtitle: 'Quiet mornings & slow trails' }
    ],
    hostCtaHeading: 'Have a spare room, a skill or a community?',
    hostCtaBody: 'Join as a host. List what you offer and welcome guests who stay long enough to belong.',
    hostCtaButton: 'Become a host',
    hostCtaLink: '/register'
  },
  about: {
    eyebrow: 'About us',
    heading: 'Helping travelers settle in, not rush through.',
    intro: 'Slow-Travel Planner started with a simple frustration: moving to a new city for a month or two meant dealing with short-term tourist pricing, lonely remote workdays, and scattered bookings.',
    bannerUrl: '',
    bannerVideoUrl: '',
    backgroundHeading: 'Our background',
    backgroundBody: 'Founded by travelers, educators, and local hosts across India, we design long-stay bundles that respect both visitors and host neighbourhoods. Every stay pairs shelter with learning and belonging.',
    missionTitle: 'Our mission',
    missionBody: 'To make one-to-three-month cultural stays effortless, fair to local communities, and deeply rewarding for travelers.',
    visionTitle: 'Our vision',
    visionBody: 'A world where travel means trading speed for connection—where visitors leave knowing neighbours, phrases, and local rhythms.',
    values: [
      { title: 'Local-first fairness', description: 'Hosts set fair monthly rates and keep control over who joins their space.' },
      { title: 'Transparent pricing', description: 'Every fee is shown upfront with a single 10% bundle fee.' },
      { title: 'Human review', description: 'Real reviewers verify every new host profile before any listing goes public.' },
      { title: 'Belonging over sightseeing', description: 'Community clubs and tutoring turn a stay into a chapter of life.' }
    ],
    achievements: [
      { metric: '3+', label: 'Curated launch cities' },
      { metric: '120+', label: 'Vetted local hosts & clubs' },
      { metric: '4.9/5', label: 'Average traveler rating' },
      { metric: '10%', label: 'Simple flat bundle fee' }
    ],
    team: [],
    journey: [
      { year: '2024', title: 'The first pilot in Goa', description: 'Paired 12 remote workers with village homestays, Konkani tutors, and Sunday walking groups.' },
      { year: '2025', title: 'Expanding to Jaipur & Pondicherry', description: 'Launched our unified booking planner with manual host vetting and transparent bundle pricing.' },
      { year: '2026', title: 'Full community platform', description: 'Introduced our host portal, role-based CMS admin system, and partner network for long-stay travelers.' }
    ]
  },
  contact: {
    eyebrow: 'Contact us',
    heading: 'We are here to help you plan calmly.',
    intro: 'Have a question about a city bundle, hosting partnership, press enquiry, or corporate retreat? Reach out and our support team will reply within one business day.',
    email: 'hello@slowtravel.example',
    supportEmail: 'support@slowtravel.example',
    phone: '+91 80 4123 5678',
    whatsapp: '+91 98765 43210',
    address: '2nd Floor, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038, India',
    hours: 'Monday – Saturday, 9:30 AM to 6:30 PM IST',
    supportNote: 'Urgent active-stay issues are prioritized 7 days a week via email and phone.',
    mapEmbedUrl: '',
    bannerUrl: ''
  },
  legal: {
    eyebrow: 'Legal & policies',
    heading: 'Privacy Policy & Terms of Service',
    lastUpdated: '2026-12-31',
    privacyTitle: 'Privacy Policy',
    privacySections: [
      {
        heading: '1. Information we collect',
        body: 'We collect only the information needed to operate your Slow-Travel account and bookings: your name, email address, role preferences, optional host profile details (city, phone, bio, offered services), booking requests, job applications, and contact enquiries.'
      },
      {
        heading: '2. How we use your data',
        body: 'We use your data to authenticate your account, display approved listings, coordinate booking approvals between travelers and hosts, respond to enquiries, evaluate career applications, and improve platform safety and reliability.'
      },
      {
        heading: '3. Sharing with hosts and reviewers',
        body: 'A traveler’s email address is shared with a host only after that host accepts the traveler’s booking request. We never sell personal data to third-party advertisers.'
      },
      {
        heading: '4. Security & retention',
        body: 'Passwords are stored using salted bcrypt hashes, API endpoints enforce role-based access control and rate limiting, and administrative actions are audited. You may request deletion of your account data at any time via our Contact page.'
      }
    ],
    termsTitle: 'Terms of Service',
    termsSections: [
      {
        heading: '1. Platform role',
        body: 'Slow-Travel Planner provides an online platform connecting travelers with independent local accommodation hosts, language tutors, and community club organisers for stays lasting one to three months.'
      },
      {
        heading: '2. Bundles, pricing & fees',
        body: 'Bundle totals equal the sum of selected monthly rates multiplied by the number of months chosen, plus a transparent 10% platform bundle fee. Each host independently accepts or declines their portion of a booking request.'
      },
      {
        heading: '3. Host verification & conduct',
        body: 'All hosts undergo manual review prior to listing visibility. Hosts and travelers agree to communicate respectfully, maintain accurate listing details, and comply with local housing and safety regulations.'
      },
      {
        heading: '4. Content & intellectual property',
        body: 'Website articles, guides, branding, and curated media remain the property of Slow-Travel Planner or their respective contributors. Unauthorized reproduction or misuse of platform content is prohibited.'
      }
    ],
    legalEmail: 'legal@slowtravel.example'
  }
};

const DEFAULT_SERVICES = [
  {
    title: 'Curated Monthly Homes',
    slug: 'curated-monthly-homes',
    category: 'accommodation',
    summary: 'Move-in ready studios, village homestays, and heritage apartments priced fairly by the month.',
    description: 'Every rental in our network is selected for extended comfort—reliable Wi-Fi, natural light, honest neighbourhood pricing, and responsive local hosts who welcome month-long guests.',
    price: 18000,
    billingPeriod: 'month',
    features: ['Verified local homeowners', 'Monthly-friendly rates', 'Quiet workspaces for remote work', 'Flexible 1 to 3 month terms'],
    badge: 'Popular',
    featured: true,
    published: true,
    order: 1
  },
  {
    title: 'Local Language Tutoring',
    slug: 'local-language-tutoring',
    category: 'language',
    summary: 'Small-group classes or 1-on-1 private tutors to help you speak comfortably with neighbours.',
    description: 'Go beyond phrasebooks with patient native speakers teaching Konkani, Hindi, French, and regional essentials tailored to real daily interactions—markets, cafés, and community meetups.',
    price: 2500,
    billingPeriod: 'month',
    features: ['Group & private options', 'Conversational real-world focus', 'Flexible weekly schedule', 'Native city-based tutors'],
    badge: 'Essential',
    featured: true,
    published: true,
    order: 2
  },
  {
    title: 'Community Clubs & Circles',
    slug: 'community-clubs-circles',
    category: 'community',
    summary: 'Join established walking groups, cooking circles, and photography clubs from week one.',
    description: 'Lonely stays end fast when you have a recurring weekly ritual. Our local clubs are run by longtime residents who introduce newcomers to hidden trails, home recipes, and creative peers.',
    price: 1200,
    billingPeriod: 'month',
    features: ['Weekly scheduled meetups', 'Hosted by local organisers', 'Small welcoming group sizes', 'Instant neighbourhood network'],
    badge: 'Community',
    featured: true,
    published: true,
    order: 3
  },
  {
    title: 'Complete Slow-Stay Bundle',
    slug: 'complete-slow-stay-bundle',
    category: 'package',
    summary: 'One unified booking combining your home, language tutor, and community club at one transparent price.',
    description: 'Use our interactive Home Page planner to select your city and stay length (1–3 months). You send a single request and track independent approvals for each part of your bundle.',
    price: 22000,
    billingPeriod: 'month',
    features: ['All 3 pillars in one request', 'Flat 10% platform bundle fee', 'Live status tracking dashboard', 'Dedicated local support'],
    badge: 'Best value',
    featured: true,
    published: true,
    order: 4
  },
  {
    title: 'Host Onboarding & Verification',
    slug: 'host-onboarding-verification',
    category: 'addon',
    summary: 'Quality review, profile coaching, and booking management tools for local hosts and clubs.',
    description: 'Independent homeowners, tutors, and club organisers can apply through our platform, get reviewed by our team, manage listing visibility, and accept or decline traveler requests safely.',
    price: 0,
    billingPeriod: 'one-time',
    features: ['Dedicated Host Dashboard', 'Manual quality verification', 'Privacy-first email reveal', 'Zero upfront listing fee'],
    badge: 'For hosts',
    featured: false,
    published: true,
    order: 5
  },
  {
    title: 'City Arrival Orientation',
    slug: 'city-arrival-orientation',
    category: 'addon',
    summary: 'A guided first-week walkthrough covering markets, transit, SIM setup, and local etiquette.',
    description: 'Hit the ground running during your first few days in Goa, Jaipur, or Pondicherry with practical insider guidance from a local host partner.',
    price: 1500,
    billingPeriod: 'one-time',
    features: ['2-hour neighbourhood tour', 'Local transport & essentials guide', 'Safety & support check-in', 'Curated café & coworking map'],
    badge: 'Optional',
    featured: false,
    published: true,
    order: 6
  }
];

const DEFAULT_BLOG = [
  {
    title: 'Why Staying One Month Changes How You Experience a City',
    slug: 'why-one-month-changes-travel',
    category: 'article',
    excerpt: 'When you stop rushing through landmarks, mornings at the bakery and weekly clubs become the real highlights of a journey.',
    content: 'Fast travel trains us to treat cities like checklists. Thirty-day stays flip the script entirely.\n\nBy week two, you know which grocer keeps the freshest fruit, which lane stays shady at noon, and how to greet your neighbours in their own language. Stress fades when there is no pressure to fit an entire region into a long weekend.\n\nSlow travel also benefits the places we visit. Monthly stays bring steady, predictable income to local homeowners, independent tutors, and neighbourhood clubs rather than concentrating revenue in short-stay tourist hubs.\n\nThat is why every Slow-Travel bundle pairs shelter with a tutor and a community club. A roof gives you rest; language gives you access; community turns a map into a home.',
    author: 'Ananya Rao',
    tags: ['Slow Travel', 'Philosophy', 'Remote Work'],
    readTime: '4 min read',
    featured: true,
    published: true,
    publishedAt: new Date('2026-11-18')
  },
  {
    title: 'First 30 Days in Pondicherry: A Slow-Traveler’s Rhythm',
    slug: 'first-30-days-in-pondicherry',
    category: 'guide',
    excerpt: 'From morning cycling along the promenade to practicing beginner French with your neighbourhood tutor.',
    content: 'Pondicherry rewards people who slow down. Early mornings begin quietly under bougainvillea balconies before the coastal sun climbs high.\n\nDuring your first week, pick a morning walking club and schedule two conversational French sessions. You will quickly notice how warmly shopkeepers respond when you greet them thoughtfully.\n\nFor longer stays, look beyond the main promenade. Adjacent streets offer peaceful flats, artisan bakeries, and community cooking circles that make your month feel effortless and grounded.',
    author: 'Meera Nair',
    tags: ['Pondicherry', 'City Guide', 'Language'],
    readTime: '5 min read',
    featured: true,
    published: true,
    publishedAt: new Date('2026-12-02')
  },
  {
    title: 'Slow-Travel Introduces Our Expanded Host & CMS Platform',
    slug: 'expanded-host-and-cms-platform',
    category: 'news',
    excerpt: 'Our team can now publish local guides, partner stories, career openings, and updated FAQs instantly with role-based controls.',
    content: 'As our community grows across Goa, Jaipur, and Pondicherry, keeping travelers and hosts informed matters more than ever.\n\nToday we are rolling out a completely dynamic website powered by a role-based Admin Department CMS. Editors, HR managers, and support teams can now collaborate securely to update services, publish articles, review job applications, and moderate traveler reviews—all reflecting live on the website.\n\nEvery new update goes through strict validation and audit logging so our platform remains fast, trustworthy, and secure.',
    author: 'Slow-Travel Team',
    tags: ['Announcement', 'Product', 'Platform'],
    readTime: '3 min read',
    featured: false,
    published: true,
    publishedAt: new Date('2026-12-15')
  },
  {
    title: 'How Language Tutors Unlock Hidden Neighbourhoods in Jaipur',
    slug: 'language-tutors-unlock-jaipur',
    category: 'article',
    excerpt: 'Learning twenty practical Hindi expressions opens doors to family kitchens, craft studios, and quieter chai stalls.',
    content: 'Most travelers rely purely on translation apps, missing the warmth and humour of everyday conversation.\n\nIn Jaipur, our partner tutors focus on real scenarios—asking about block-printing techniques, bargaining kindly at local markets, and joining evening neighbourhood gatherings.\n\nWithin four weeks of light practice, guests report feeling less like outsiders and far more confident navigating the Pink City independently.',
    author: 'Rohan Deshmukh',
    tags: ['Jaipur', 'Tutoring', 'Culture'],
    readTime: '4 min read',
    featured: false,
    published: true,
    publishedAt: new Date('2026-12-22')
  }
];

const DEFAULT_JOBS = [
  {
    title: 'City Community Coordinator (Goa)',
    department: 'Community & Operations',
    location: 'Goa, India',
    type: 'full-time',
    workMode: 'hybrid',
    compensation: '₹4.8L – ₹6.5L / year',
    summary: 'Welcome incoming slow travelers, verify new local hosts, and nurture weekly clubs across North and South Goa.',
    responsibilities: [
      'Onboard and verify local homestay owners, tutors, and club organisers',
      'Host monthly welcome meetups for arriving 1–3 month travelers',
      'Coordinate host responses and resolve local stay questions quickly',
      'Document neighbourhood tips for the Slow-Travel Blog'
    ],
    requirements: [
      '2+ years in hospitality, community management, or operations',
      'Deep familiarity with Goa neighbourhoods and local networks',
      'Strong communication skills in English and Hindi or Konkani'
    ],
    deadline: '2027-02-28',
    published: true
  },
  {
    title: 'Content & Editorial Intern',
    department: 'Marketing & Content',
    location: 'Remote (India)',
    type: 'internship',
    workMode: 'remote',
    compensation: '₹15,000 / month stipend',
    summary: 'Research and craft thoughtful slow-travel city guides, interview hosts, and support our CMS editorial calendar.',
    responsibilities: [
      'Draft 2–3 well-researched articles or host stories per week',
      'Update FAQs, partner spotlights, and destination copy inside the CMS',
      'Assist with photo curation and newsletter editing'
    ],
    requirements: [
      'Clear, warm writing voice with strong attention to detail',
      'Curiosity about sustainable travel and Indian cities',
      'Portfolio or 2 writing samples'
    ],
    deadline: '2027-02-15',
    published: true
  },
  {
    title: 'Full-Stack Web Developer (Next.js & Node)',
    department: 'Engineering',
    location: 'Bengaluru / Remote',
    type: 'full-time',
    workMode: 'remote',
    compensation: '₹10L – ₹16L / year',
    summary: 'Build calm, reliable booking workflows, CMS tools, and APIs that power our growing network of travelers and hosts.',
    responsibilities: [
      'Develop features across Next.js App Router, Express 5, and MongoDB',
      'Maintain strong security, accessibility, and performance standards',
      'Collaborate closely with design and operations teams'
    ],
    requirements: [
      '2+ years with React/Next.js and Node.js REST APIs',
      'Solid understanding of MongoDB/Mongoose and authentication',
      'Care for clean UX and readable code'
    ],
    deadline: '2027-03-31',
    published: true
  },
  {
    title: 'Customer Support & Trust Specialist',
    department: 'Support',
    location: 'Remote (India)',
    type: 'part-time',
    workMode: 'remote',
    compensation: '₹22,000 – ₹30,000 / month',
    summary: 'Help travelers track bundle requests, answer pre-booking enquiries, and assist with host profile verification.',
    responsibilities: [
      'Respond promptly to Contact Us enquiries and active-stay messages',
      'Review newly submitted host applications and traveler testimonials',
      'Identify recurring questions and feed them into the FAQ library'
    ],
    requirements: [
      'Empathetic, clear written communication',
      'Comfortable working with web admin dashboards',
      'Prior support or travel coordination experience is a plus'
    ],
    deadline: '2027-02-20',
    published: true
  }
];

const DEFAULT_PARTNERS = [
  {
    name: 'Coastal Craft Collective',
    type: 'partner',
    logoUrl: '',
    websiteUrl: 'https://example.com',
    description: 'Connects Slow-Travel guests in Goa with local ceramicists, weavers, and weekend craft circles.',
    highlight: '30+ workshops hosted',
    featured: true,
    published: true,
    order: 1
  },
  {
    name: 'Deccan Remote Guild',
    type: 'client',
    logoUrl: '',
    websiteUrl: 'https://example.com',
    description: 'Uses Slow-Travel bundles to place distributed product and design teams in month-long retreats across India.',
    highlight: '45 team stays booked',
    featured: true,
    published: true,
    order: 2
  },
  {
    name: 'BhashaBridge Tutors',
    type: 'alliance',
    logoUrl: '',
    websiteUrl: 'https://example.com',
    description: 'Curriculum and training alliance supporting our native Konkani, Hindi, and French city tutors.',
    highlight: 'Official language alliance',
    featured: true,
    published: true,
    order: 3
  },
  {
    name: 'Heritage Stays Jaipur',
    type: 'partner',
    logoUrl: '',
    websiteUrl: 'https://example.com',
    description: 'A trusted collective of restored family havelis offering honest monthly rates in Jaipur’s old city.',
    highlight: '18 verified homes',
    featured: true,
    published: true,
    order: 4
  },
  {
    name: 'OpenLens Photo Clubs',
    type: 'collaboration',
    logoUrl: '',
    websiteUrl: 'https://example.com',
    description: 'Local photowalk organisers running Sunday morning film and digital walks for newcomers and residents.',
    highlight: 'Active in 3 cities',
    featured: false,
    published: true,
    order: 5
  },
  {
    name: 'Northstar Studio Labs',
    type: 'client',
    logoUrl: '',
    websiteUrl: 'https://example.com',
    description: 'Sponsors quarterly two-month sabbatical stays for senior designers and writers.',
    highlight: 'Sabbatical partner',
    featured: false,
    published: true,
    order: 6
  }
];

const DEFAULT_TESTIMONIALS = [];

const DEFAULT_FAQS = [
  {
    category: 'Booking & Pricing',
    question: 'How long can I stay?',
    answer: 'You can book stays for one, two, or three months. Your total is simply the sum of each selected monthly rate multiplied by the number of months, plus a transparent 10% bundle fee.',
    featured: true,
    published: true,
    order: 1
  },
  {
    category: 'General',
    question: 'What is included in a Slow-Travel bundle?',
    answer: 'Every bundle pairs one local place to stay, one language tutor (group or private), and one community club in the same city—submitted together as a single request with one total.',
    featured: true,
    published: true,
    order: 2
  },
  {
    category: 'Booking & Pricing',
    question: 'When is my stay confirmed?',
    answer: 'Each host independently reviews and accepts or declines their own part of the bundle. You can track all three statuses in real time from the My bookings page.',
    featured: true,
    published: true,
    order: 3
  },
  {
    category: 'Hosts & Services',
    question: 'Who are the hosts and how are they verified?',
    answer: 'Our hosts are local homeowners, native language tutors, and community club organisers. Every new host profile goes through manual admin review before any listing is visible to travelers.',
    featured: true,
    published: true,
    order: 4
  },
  {
    category: 'Hosts & Services',
    question: 'How can I become a host on Slow-Travel?',
    answer: 'Register for a host account, select whether you offer a home, tutoring, or a community club, and submit your profile. Once approved by our Admin team, your listings go live immediately.',
    featured: false,
    published: true,
    order: 5
  },
  {
    category: 'Community & Safety',
    question: 'When is my contact information shared with hosts?',
    answer: 'Your email address is kept private and is only revealed to a host after they formally accept your booking request.',
    featured: false,
    published: true,
    order: 6
  },
  {
    category: 'Community & Safety',
    question: 'Can I book my own listing as a provider?',
    answer: 'No. For fairness and platform integrity, the system prevents users from booking their own listings.',
    featured: false,
    published: true,
    order: 7
  },
  {
    category: 'Support',
    question: 'How do I reach customer support or suggest a partnership?',
    answer: 'Use the Contact Us page to submit an enquiry anytime, or email hello@slowtravel.example. Our support team responds within one business day.',
    featured: false,
    published: true,
    order: 8
  }
];

export async function seedCmsIfEmpty() {
  for (const [key, data] of Object.entries(DEFAULT_SITE_CONTENT)) {
    const exists = await SiteContent.exists({ key });
    if (!exists) {
      await SiteContent.create({ key, data });
    }
  }

  if ((await ServiceItem.countDocuments()) === 0) await ServiceItem.insertMany(DEFAULT_SERVICES);
  if ((await BlogPost.countDocuments()) === 0) await BlogPost.insertMany(DEFAULT_BLOG);
  if ((await JobOpening.countDocuments()) === 0) await JobOpening.insertMany(DEFAULT_JOBS);
  if ((await Partner.countDocuments()) === 0) await Partner.insertMany(DEFAULT_PARTNERS);
  if (DEFAULT_TESTIMONIALS.length && (await Testimonial.countDocuments()) === 0) await Testimonial.insertMany(DEFAULT_TESTIMONIALS);
  if ((await FaqItem.countDocuments()) === 0) await FaqItem.insertMany(DEFAULT_FAQS);
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  await mongoose.connect(process.env.MONGO_URI);
  await seedCmsIfEmpty();
  console.log('CMS seeded safely (only empty collections populated).');
  await mongoose.disconnect();
}

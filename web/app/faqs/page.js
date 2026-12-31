'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { api } from '../authContext';
import { PageHero } from '../components/CmsUi';

const CATS = ['All', 'General', 'Booking & Pricing', 'Hosts & Services', 'Community & Safety', 'Support'];

export default function FaqsPage() {
  const [faqs, setFaqs] = useState(null);
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    if (q.trim()) params.set('q', q.trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    api(`/cms/faqs${qs}`).then(list => {
      setError('');
      setFaqs(list);
      if (list.length && !openId) setOpenId(list[0]._id);
    }).catch(err => setError(err.message));
  }, [category, q, openId]);

  return (
    <main id="main">
      <PageHero
        eyebrow="FAQs"
        title="Frequently asked questions."
        subtitle="Quick, clear answers about bundles, pricing, host verification, privacy, and support."
      />

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        <div className="toolbar">
          <div className="tabs" role="tablist" aria-label="FAQ categories" style={{ margin: 0 }}>
            {CATS.map(cat => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={`tab${category === cat ? ' on' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="inline-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Filter questions..."
              value={q}
              onChange={e => setQ(e.target.value)}
              aria-label="Filter FAQs"
            />
          </div>
        </div>

        {error && <p className="fielderr" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        {!faqs && !error && <div className="skel card" style={{ marginTop: 20 }} />}
        {faqs?.length === 0 && <p className="empty" style={{ marginTop: 20 }}>No matching questions found.</p>}

        <div className="faq" style={{ maxWidth: 860 }}>
          {faqs?.map(item => {
            const open = openId === item._id;
            return (
              <div className="faqitem" key={item._id}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? '' : item._id)}
                >
                  <span>
                    <small className="faq-cat">{item.category}</small>
                    {item.question}
                  </span>
                  <span aria-hidden="true" style={{ fontSize: 22 }}>{open ? '–' : '+'}</span>
                </button>
                {open && <p className="ans">{item.answer}</p>}
              </div>
            );
          })}
        </div>

        <section className="hostband" style={{ marginTop: 40 }}>
          <div>
            <h2>Still have a question?</h2>
            <p>Our team is happy to help with custom stays, hosting onboarding, or partner enquiries.</p>
          </div>
          <Link href="/contact" className="btn tan">Contact support</Link>
        </section>
      </div>
    </main>
  );
}

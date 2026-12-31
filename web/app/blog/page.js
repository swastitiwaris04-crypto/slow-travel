'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowRight } from 'lucide-react';
import { api } from '../authContext';
import { PageHero, MediaFrame, formatDate } from '../components/CmsUi';

const CATS = [
  ['all', 'All posts'],
  ['article', 'Articles'],
  ['guide', 'City Guides'],
  ['news', 'Company News'],
  ['update', 'Updates']
];

const TONES = {
  article: '#6b5344',
  guide: '#3e6670',
  news: '#3d5648',
  update: '#8a5340'
};

export default function BlogPage() {
  const [posts, setPosts] = useState(null);
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [queryText, setQueryText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (queryText.trim()) params.set('q', queryText.trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    api(`/cms/blog${qs}`)
      .then(data => { setError(''); setPosts(data); })
      .catch(err => setError(err.message));
  }, [category, queryText]);

  function onSearch(e) {
    e.preventDefault();
    setQueryText(q);
  }

  return (
    <main id="main">
      <PageHero
        eyebrow="Blog & insights"
        title="Stories, city guides & company updates."
        subtitle="Knowledge-sharing content on slow travel, neighbourhood culture, language learning, and news from our community."
      />

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        <div className="toolbar">
          <div className="tabs" role="tablist" aria-label="Blog categories" style={{ margin: 0 }}>
            {CATS.map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={category === val}
                className={`tab${category === val ? ' on' : ''}`}
                onClick={() => setCategory(val)}
              >
                {label}
              </button>
            ))}
          </div>
          <form onSubmit={onSearch} className="inline-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search articles..."
              value={q}
              onChange={e => setQ(e.target.value)}
              aria-label="Search articles"
            />
            <button type="submit" className="btn dark small">Search</button>
          </form>
        </div>

        {error && <p className="fielderr" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        {!posts && !error && (
          <div className="offergrid" style={{ marginTop: 24 }}>
            <div className="skel card" /><div className="skel card" /><div className="skel card" />
          </div>
        )}
        {posts?.length === 0 && (
          <p className="empty" style={{ marginTop: 20 }}>No matching articles found. Try clearing your search or choosing another category.</p>
        )}

        <div className="bloggrid">
          {posts?.map(post => (
            <article key={post._id} className="panel blogcard">
              <MediaFrame
                imageUrl={post.coverImage}
                videoUrl={post.videoUrl}
                alt={post.title}
                className="blog-media"
                tone={TONES[post.category] || '#5a4a3d'}
              >
                {post.featured && <span className="media-badge">Featured</span>}
              </MediaFrame>
              <div className="blog-body">
                <div className="blog-meta">
                  <span className="badge">{post.category}</span>
                  <span className="muted">{formatDate(post.publishedAt)} · {post.readTime}</span>
                </div>
                <h3><Link href={`/blog/${post.slug}`} className="plainlink">{post.title}</Link></h3>
                {post.excerpt && <p className="muted">{post.excerpt}</p>}
                {post.tags?.length > 0 && (
                  <div className="tagrow">
                    {post.tags.slice(0, 3).map(tag => <span key={tag} className="lang">{tag}</span>)}
                  </div>
                )}
                <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: 13.5 }}>By {post.author}</span>
                  <Link href={`/blog/${post.slug}`} className="readlink">
                    Read article <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

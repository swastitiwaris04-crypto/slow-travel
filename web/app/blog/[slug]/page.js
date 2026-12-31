'use client';
import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../authContext';
import { MediaFrame, formatDate } from '../../components/CmsUi';

function BlogDetailInner() {
  const params = useParams();
  const slug = params?.slug;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    api(`/cms/blog/${slug}`).then(setData).catch(err => setError(err.message));
  }, [slug]);

  if (!data && !error) {
    return <main id="main" className="page"><div className="narrow stack"><div className="skel tile" /><div className="skel card" /></div></main>;
  }
  if (error || !data?.post) {
    return (
      <main id="main" className="page">
        <div className="narrow panel">
          <h1>Article not found</h1>
          <p className="lede" style={{ margin: '8px 0 16px' }}>{error || 'This post may have been unpublished or moved.'}</p>
          <Link href="/blog" className="btn dark">Back to blog</Link>
        </div>
      </main>
    );
  }

  const { post, related = [] } = data;
  const paragraphs = String(post.content || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean);

  return (
    <main id="main" className="page">
      <article className="wrap article-wrap">
        <Link href="/blog" className="btn ghost small" style={{ marginBottom: 20 }}>
          <ArrowLeft size={16} aria-hidden="true" /> All articles
        </Link>
        <div className="blog-meta" style={{ marginBottom: 12 }}>
          <span className="badge">{post.category}</span>
          <span className="muted">{formatDate(post.publishedAt)} · {post.readTime}</span>
        </div>
        <h1>{post.title}</h1>
        {post.excerpt && <p className="lede" style={{ marginTop: 12 }}>{post.excerpt}</p>}
        <p className="muted" style={{ marginTop: 10 }}>Written by <strong>{post.author}</strong></p>

        {(post.coverImage || post.videoUrl) && (
          <div style={{ marginTop: 24 }}>
            <MediaFrame imageUrl={post.coverImage} videoUrl={post.videoUrl} alt={post.title} className="article-hero-media" />
          </div>
        )}

        <div className="prose">
          {paragraphs.map((p, idx) => <p key={idx}>{p}</p>)}
        </div>

        {post.tags?.length > 0 && (
          <div className="tagrow" style={{ marginTop: 24 }}>
            {post.tags.map(tag => <span key={tag} className="lang">#{tag}</span>)}
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="wrap section">
          <h2>More from the journal</h2>
          <div className="offergrid" style={{ marginTop: 18 }}>
            {related.map(item => (
              <Link key={item._id} href={`/blog/${item.slug}`} className="panel plaincard">
                <span className="badge">{item.category}</span>
                <h3 style={{ marginTop: 10 }}>{item.title}</h3>
                <p className="muted" style={{ marginTop: 6 }}>{item.excerpt}</p>
                <small className="muted" style={{ display: 'block', marginTop: 10 }}>{formatDate(item.publishedAt)} · {item.readTime}</small>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default function BlogDetailPage() {
  return (
    <Suspense fallback={<main id="main" className="page"><div className="narrow stack"><div className="skel tile" /><div className="skel card" /></div></main>}>
      <BlogDetailInner />
    </Suspense>
  );
}

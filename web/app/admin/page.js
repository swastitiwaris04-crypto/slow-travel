'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard, ShieldCheck, Settings, Home, Info, Phone, FileText,
  Briefcase, Users, Newspaper, Handshake, Star, HelpCircle, MessageSquare,
  Image as ImageIcon, MapPin, UserCog, ScrollText
} from 'lucide-react';
import { api, ADMIN_ROLES } from '../authContext';
import { useRequireRole, GuardSkeleton } from '../useRequireRole';
import { rupee, useToast } from '../ui';
import { ROLE_LABELS } from '../components/CmsUi';
import PageEditor from './cms/PageEditors';
import {
  ServicesManager, BlogManager, CareersManager, ApplicationsManager,
  PartnersManager, TestimonialsManager, FaqsManager, EnquiriesManager,
  MediaLibrary, CitiesManager, UsersRoleManager, AuditLogViewer
} from './cms/CollectionEditors';

const TABS = ['pending', 'approved', 'rejected'];
const LABEL = { rental: 'home', tutor: 'tutoring', club: 'club' };

const NAV_SECTIONS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard, roles: ['admin', 'editor', 'hr', 'support'] },
  { id: 'providers', label: 'Host Approvals', Icon: ShieldCheck, roles: ['admin'] },
  { id: 'settings', label: 'Site Settings', Icon: Settings, roles: ['admin', 'editor'] },
  { id: 'page-home', label: 'Home Page', Icon: Home, roles: ['admin', 'editor'] },
  { id: 'page-about', label: 'About Us', Icon: Info, roles: ['admin', 'editor'] },
  { id: 'services', label: 'Services / Products', Icon: Briefcase, roles: ['admin', 'editor'] },
  { id: 'blog', label: 'Blog / Insights', Icon: Newspaper, roles: ['admin', 'editor'] },
  { id: 'partners', label: 'Clients & Partners', Icon: Handshake, roles: ['admin', 'editor'] },
  { id: 'testimonials', label: 'Testimonials', Icon: Star, roles: ['admin', 'editor', 'support'] },
  { id: 'faqs', label: 'FAQs', Icon: HelpCircle, roles: ['admin', 'editor'] },
  { id: 'page-contact', label: 'Contact Info', Icon: Phone, roles: ['admin', 'editor'] },
  { id: 'enquiries', label: 'Contact Enquiries', Icon: MessageSquare, roles: ['admin', 'support'] },
  { id: 'page-legal', label: 'Privacy & Terms', Icon: FileText, roles: ['admin', 'editor'] },
  { id: 'careers', label: 'Careers', Icon: Users, roles: ['admin', 'hr'] },
  { id: 'applications', label: 'Job Applications', Icon: Briefcase, roles: ['admin', 'hr'] },
  { id: 'media', label: 'Media Library', Icon: ImageIcon, roles: ['admin', 'editor'] },
  { id: 'cities', label: 'Destinations / Cities', Icon: MapPin, roles: ['admin', 'editor'] },
  { id: 'users', label: 'Admin Roles & Users', Icon: UserCog, roles: ['admin'] },
  { id: 'audit', label: 'Audit Log', Icon: ScrollText, roles: ['admin'] }
];

function ProvidersPanel() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  function load(nextTab = tab) {
    setError('');
    api(`/admin/providers?status=${nextTab}`, { token: localStorage.getItem('token') })
      .then(setList).catch(err => setError(err.message));
  }

  useEffect(() => {
    let active = true;
    api(`/admin/providers?status=${tab}`, { token: localStorage.getItem('token') })
      .then(data => { if (active) { setError(''); setList(data); } })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [tab]);

  async function setStatus(provider, status) {
    setBusy(provider._id + status);
    try {
      await api(`/admin/providers/${provider._id}`, {
        method: 'PATCH',
        token: localStorage.getItem('token'),
        body: { status }
      });
      toast(status === 'approved' ? `${provider.user?.name || 'Host'} approved.` : `${provider.user?.name || 'Host'} declined.`);
      load();
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="panel stack">
      <div>
        <h2>Host approvals</h2>
        <p className="note">Review local homeowners, language tutors, and community club organisers.</p>
      </div>
      <div className="tabs" role="tablist" aria-label="Provider status" style={{ margin: 0 }}>
        {TABS.map(name => (
          <button key={name} type="button" role="tab" className={'tab' + (tab === name ? ' on' : '')} aria-selected={tab === name}
            onClick={() => { setList(null); setTab(name); }}>
            {name}
          </button>
        ))}
      </div>
      {error && <p className="fielderr" role="alert">{error}</p>}
      {!list && !error && <div className="skel card" />}
      {list?.length === 0 && <p className="empty">No {tab} hosts.</p>}
      <div className="inbox">
        {list?.map(provider => (
          <article key={provider._id} className="request">
            <div>
              <strong>{provider.user?.name}</strong>
              <span className={'badge ' + provider.status} style={{ marginLeft: 8 }}>{provider.status}</span>
              <p className="muted">{provider.user?.email}</p>
              <p className="muted">{provider.city} · {provider.phone} · offers {(provider.services || []).map(service => LABEL[service] || service).join(', ')}</p>
              {provider.bio && <p>{provider.bio}</p>}
            </div>
            <div className="actions">
              {provider.status !== 'approved' && (
                <button type="button" className="btn teal small" disabled={!!busy} onClick={() => setStatus(provider, 'approved')}>
                  {busy === provider._id + 'approved' ? 'Saving...' : 'Approve'}
                </button>
              )}
              {provider.status !== 'rejected' && (
                <button type="button" className="btn danger small" disabled={!!busy} onClick={() => setStatus(provider, 'rejected')}>
                  {busy === provider._id + 'rejected' ? 'Saving...' : 'Reject'}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function AdminInner() {
  const { user, loading, allowed } = useRequireRole(ADMIN_ROLES);
  const [section, setSection] = useState('overview');
  const [overview, setOverview] = useState(null);

  const allowedSections = useMemo(() => {
    const roles = user?.roles || [];
    if (roles.includes('admin')) return NAV_SECTIONS;
    return NAV_SECTIONS.filter(item => item.roles.some(r => roles.includes(r)));
  }, [user]);

  useEffect(() => {
    if (!allowed) return;
    api('/admin/cms/overview', { token: localStorage.getItem('token') })
      .then(setOverview).catch(() => {});
  }, [allowed, section]);

  if (loading || !allowed) {
    return <GuardSkeleton />;
  }

  const c = overview?.counts || {};
  const roleBadges = (user.roles || []).filter(r => ['admin', 'editor', 'hr', 'support'].includes(r));

  return (
    <main id="main" className="page">
      <div className="wrap">
        <div className="cms-top">
          <div>
            <p className="eyebrow">Admin Department CMS</p>
            <h1>Manage your website</h1>
          </div>
          <div className="chips">
            {roleBadges.map(r => <span key={r} className="badge accepted">{ROLE_LABELS[r]}</span>)}
            <Link href="/" className="btn ghost small">View live site</Link>
          </div>
        </div>

        <div className="adminshell">
          <aside className="adminside panel" aria-label="CMS modules">
            {allowedSections.map(item => (
              <button
                key={item.id}
                type="button"
                className={`adminnav-btn${section === item.id ? ' on' : ''}`}
                onClick={() => setSection(item.id)}
              >
                <item.Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            ))}
          </aside>

          <div className="adminmain">
            {section === 'overview' && (
              <div className="stack">
                <div className="stats" style={{ margin: 0 }}>
                  <div className="stat"><strong>{overview?.bookings ?? '—'}</strong><span>Total bookings</span></div>
                  <div className="stat"><strong>{overview ? rupee(overview.volume) : '—'}</strong><span>Booking value</span></div>
                  <div className="stat"><strong>{overview ? rupee(overview.commission) : '—'}</strong><span>Commission</span></div>
                  <div className="stat"><strong>{c.pendingProviders ?? '—'}</strong><span>Pending hosts</span></div>
                </div>
                <div className="panel stack">
                  <h2>CMS quick stats</h2>
                  <div className="stats" style={{ margin: 0 }}>
                    <div className="stat"><strong>{c.services ?? 0}</strong><span>Services</span></div>
                    <div className="stat"><strong>{c.posts ?? 0}</strong><span>Blog posts</span></div>
                    <div className="stat"><strong>{c.jobs ?? 0}</strong><span>Open roles</span></div>
                    <div className="stat"><strong>{c.newApplications ?? 0}</strong><span>New applications</span></div>
                    <div className="stat"><strong>{c.partners ?? 0}</strong><span>Partners</span></div>
                    <div className="stat"><strong>{c.pendingTestimonials ?? 0}</strong><span>Pending reviews</span></div>
                    <div className="stat"><strong>{c.newEnquiries ?? 0}</strong><span>New enquiries</span></div>
                    <div className="stat"><strong>{c.media ?? 0}</strong><span>Media assets</span></div>
                  </div>
                  <p className="note">Every change saved in this panel publishes directly to the live website with validation and audit logging.</p>
                </div>
              </div>
            )}
            {section === 'providers' && <ProvidersPanel />}
            {section === 'settings' && <PageEditor key="settings" pageKey="settings" />}
            {section === 'page-home' && <PageEditor key="home" pageKey="home" />}
            {section === 'page-about' && <PageEditor key="about" pageKey="about" />}
            {section === 'page-contact' && <PageEditor key="contact" pageKey="contact" />}
            {section === 'page-legal' && <PageEditor key="legal" pageKey="legal" />}
            {section === 'services' && <ServicesManager />}
            {section === 'blog' && <BlogManager />}
            {section === 'partners' && <PartnersManager />}
            {section === 'testimonials' && <TestimonialsManager />}
            {section === 'faqs' && <FaqsManager />}
            {section === 'enquiries' && <EnquiriesManager />}
            {section === 'careers' && <CareersManager />}
            {section === 'applications' && <ApplicationsManager />}
            {section === 'media' && <MediaLibrary />}
            {section === 'cities' && <CitiesManager />}
            {section === 'users' && <UsersRoleManager />}
            {section === 'audit' && <AuditLogViewer />}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function Admin() {
  return (
    <Suspense fallback={<GuardSkeleton />}>
      <AdminInner />
    </Suspense>
  );
}

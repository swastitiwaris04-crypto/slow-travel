'use client';
import { useEffect, useState } from 'react';
import { MapPin, Briefcase, Clock } from 'lucide-react';
import { api } from '../authContext';
import { Modal, useToast } from '../ui';
import { PageHero } from '../components/CmsUi';

const JOB_FILTERS = [
  ['all', 'All openings'],
  ['full-time', 'Full-time'],
  ['part-time', 'Part-time'],
  ['internship', 'Internships'],
  ['contract', 'Contract']
];

const emptyApp = { applicantName: '', email: '', phone: '', experience: '', portfolioUrl: '', resumeUrl: '', coverLetter: '' };

export default function CareersPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [form, setForm] = useState(emptyApp);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const qs = filter === 'all' ? '' : `?type=${filter}`;
    api(`/cms/careers${qs}`)
      .then(data => { setError(''); setJobs(data); })
      .catch(err => setError(err.message));
  }, [filter]);

  const set = key => e => setForm({ ...form, [key]: e.target.value });

  async function submitApplication(e) {
    e.preventDefault();
    if (!selectedJob) return;
    setFormError('');
    setBusy(true);
    try {
      await api(`/cms/careers/${selectedJob._id}/apply`, { method: 'POST', body: form });
      toast(`Application sent for ${selectedJob.title}.`);
      setForm(emptyApp);
      setSelectedJob(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main">
      <PageHero
        eyebrow="Careers"
        title="Help build calmer ways to travel and belong."
        subtitle="We are a small, mission-driven team hiring coordinators, storytellers, engineers, and interns across India and remote locations."
      />

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        <div className="offergrid" style={{ marginBottom: 32 }}>
          <article className="panel">
            <h3>Remote-friendly culture</h3>
            <p>Flexible working rhythms built around trust, ownership, and real slow-travel curiosity.</p>
          </article>
          <article className="panel">
            <h3>Learn by exploring</h3>
            <p>Annual stay stipends so team members experience our partner cities firsthand.</p>
          </article>
          <article className="panel">
            <h3>Meaningful local impact</h3>
            <p>Every role directly supports independent homeowners, tutors, and neighbourhood clubs.</p>
          </article>
        </div>

        <div className="tabs" role="tablist" aria-label="Job types">
          {JOB_FILTERS.map(([val, label]) => (
            <button
              key={val}
              type="button"
              role="tab"
              aria-selected={filter === val}
              className={`tab${filter === val ? ' on' : ''}`}
              onClick={() => setFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="fielderr" role="alert">{error}</p>}
        {!jobs && !error && <div className="skel card" />}
        {jobs?.length === 0 && (
          <p className="empty">No open positions match this filter right now. Check back soon or send an introduction via our Contact page.</p>
        )}

        <div className="stack">
          {jobs?.map(job => (
            <article key={job._id} className="panel jobcard">
              <div className="jobhead">
                <div>
                  <div className="tagrow" style={{ marginBottom: 8 }}>
                    <span className="badge accepted">{job.type}</span>
                    <span className="badge">{job.workMode}</span>
                    <span className="badge">{job.department}</span>
                  </div>
                  <h3>{job.title}</h3>
                  <div className="jobmeta muted">
                    <span><MapPin size={15} aria-hidden="true" /> {job.location}</span>
                    {job.compensation && <span><Briefcase size={15} aria-hidden="true" /> {job.compensation}</span>}
                    {job.deadline && <span><Clock size={15} aria-hidden="true" /> Apply by {job.deadline}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn dark small"
                  onClick={() => { setFormError(''); setSelectedJob(job); }}
                >
                  Apply now
                </button>
              </div>
              {job.summary && <p style={{ marginTop: 12 }}>{job.summary}</p>}
              {(job.responsibilities?.length > 0 || job.requirements?.length > 0) && (
                <div className="two-col" style={{ marginTop: 16 }}>
                  {job.responsibilities?.length > 0 && (
                    <div>
                      <p className="legend" style={{ marginBottom: 6 }}>Responsibilities</p>
                      <ul className="bulletlist">
                        {job.responsibilities.map(item => <li key={item}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                  {job.requirements?.length > 0 && (
                    <div>
                      <p className="legend" style={{ marginBottom: 6 }}>Requirements</p>
                      <ul className="bulletlist">
                        {job.requirements.map(item => <li key={item}>{item}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>

      <Modal
        open={!!selectedJob}
        title={selectedJob ? `Apply: ${selectedJob.title}` : 'Apply'}
        onClose={() => !busy && setSelectedJob(null)}
      >
        <form onSubmit={submitApplication} className="stack" style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: 4 }}>
          <div className="field">
            <label htmlFor="app-name">Full name *</label>
            <input id="app-name" required value={form.applicantName} onChange={set('applicantName')} />
          </div>
          <div className="two-col-tight">
            <div className="field">
              <label htmlFor="app-email">Email *</label>
              <input id="app-email" type="email" required value={form.email} onChange={set('email')} />
            </div>
            <div className="field">
              <label htmlFor="app-phone">Phone</label>
              <input id="app-phone" type="tel" value={form.phone} onChange={set('phone')} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="app-exp">Relevant experience</label>
            <input id="app-exp" value={form.experience} onChange={set('experience')} placeholder="e.g. 2 years in community ops" />
          </div>
          <div className="two-col-tight">
            <div className="field">
              <label htmlFor="app-resume">Resume URL</label>
              <input id="app-resume" type="url" value={form.resumeUrl} onChange={set('resumeUrl')} placeholder="https://..." />
            </div>
            <div className="field">
              <label htmlFor="app-port">Portfolio / LinkedIn URL</label>
              <input id="app-port" type="url" value={form.portfolioUrl} onChange={set('portfolioUrl')} placeholder="https://..." />
            </div>
          </div>
          <div className="field">
            <label htmlFor="app-cover">Why would you like to join? *</label>
            <textarea id="app-cover" rows={4} required minLength={20} value={form.coverLetter} onChange={set('coverLetter')} placeholder="Share your interest and a quick highlight of relevant work..." />
          </div>
          {formError && <p className="fielderr" role="alert">{formError}</p>}
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setSelectedJob(null)} disabled={busy}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Submitting...' : 'Submit application'}</button>
          </div>
        </form>
      </Modal>
    </main>
  );
}

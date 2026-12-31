'use client';
import { useEffect, useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { api, useSite } from '../../authContext';
import { useToast } from '../../ui';

const PAGE_LABELS = {
  settings: 'Site Settings & Footer',
  home: 'Home Page',
  about: 'About Us Page',
  contact: 'Contact Us Page',
  legal: 'Privacy Policy & Terms'
};

function ListEditor({ label, items = [], fields, onChange, emptyItem }) {
  const list = Array.isArray(items) ? items : [];
  function update(idx, key, val) {
    const next = list.map((item, i) => (i === idx ? { ...item, [key]: val } : item));
    onChange(next);
  }
  function add() {
    onChange([...list, { ...emptyItem }]);
  }
  function remove(idx) {
    onChange(list.filter((_, i) => i !== idx));
  }

  return (
    <div className="cms-listblock">
      <div className="cms-listhead">
        <p className="legend">{label}</p>
        <button type="button" className="btn ghost small" onClick={add}>
          <Plus size={15} aria-hidden="true" /> Add item
        </button>
      </div>
      {list.length === 0 && <p className="note">No items yet. Click &ldquo;Add item&rdquo; to create one.</p>}
      <div className="stack">
        {list.map((item, idx) => (
          <div key={idx} className="cms-rowcard">
            <div className="cms-rowfields">
              {fields.map(f => (
                <div className="field" key={f.key} style={f.full ? { gridColumn: '1 / -1' } : undefined}>
                  <label>{f.label}</label>
                  {f.type === 'textarea' ? (
                    <textarea
                      rows={f.rows || 2}
                      value={item[f.key] ?? ''}
                      onChange={e => update(idx, f.key, e.target.value)}
                      placeholder={f.placeholder || ''}
                    />
                  ) : (
                    <input
                      type={f.type || 'text'}
                      value={item[f.key] ?? ''}
                      onChange={e => update(idx, f.key, e.target.value)}
                      placeholder={f.placeholder || ''}
                    />
                  )}
                </div>
              ))}
            </div>
            <button type="button" className="btn danger small" onClick={() => remove(idx)} aria-label={`Remove item ${idx + 1}`}>
              <Trash2 size={15} aria-hidden="true" /> Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PageEditor({ pageKey }) {
  const toast = useToast();
  const { refreshSite } = useSite();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState('');

  useEffect(() => {
    let active = true;
    api(`/admin/cms/pages/${pageKey}`, { token: localStorage.getItem('token') })
      .then(res => {
        if (!active) return;
        setError('');
        setData(res.data || {});
        setUpdatedAt(res.updatedAt || '');
      })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [pageKey]);

  const set = (key, val) => setData(prev => ({ ...prev, [key]: val }));
  const inp = key => e => set(key, e.target.value);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api(`/admin/cms/pages/${pageKey}`, {
        method: 'PUT',
        token: localStorage.getItem('token'),
        body: { data }
      });
      setData(res.data || {});
      setUpdatedAt(res.updatedAt || '');
      if (['settings', 'contact'].includes(pageKey)) refreshSite();
      toast(`${PAGE_LABELS[pageKey]} saved and published live.`);
    } catch (err) {
      setError(err.message);
      toast(err.message, 'bad');
    } finally {
      setSaving(false);
    }
  }

  if (!data && !error) return <div className="skel card" />;

  return (
    <form onSubmit={save} className="panel stack">
      <div className="cms-head">
        <div>
          <h2>{PAGE_LABELS[pageKey]}</h2>
          {updatedAt && <p className="note">Last updated: {new Date(updatedAt).toLocaleString('en-IN')}</p>}
        </div>
        <button type="submit" className="btn dark small" disabled={saving || !data}>
          <Save size={15} aria-hidden="true" /> {saving ? 'Saving...' : 'Save & Publish'}
        </button>
      </div>
      {error && <p className="fielderr" role="alert">{error}</p>}

      {data && pageKey === 'settings' && (
        <div className="stack">
          <div className="cms-grid2">
            <div className="field"><label>Brand name</label><input value={data.brandName || ''} onChange={inp('brandName')} /></div>
            <div className="field"><label>Site title</label><input value={data.siteTitle || ''} onChange={inp('siteTitle')} /></div>
            <div className="field"><label>Support email</label><input type="email" value={data.supportEmail || ''} onChange={inp('supportEmail')} /></div>
            <div className="field"><label>Support phone</label><input value={data.supportPhone || ''} onChange={inp('supportPhone')} /></div>
            <div className="field"><label>Logo image URL</label><input value={data.logoUrl || ''} onChange={inp('logoUrl')} placeholder="/uploads/... or https://..." /></div>
            <div className="field"><label>Announcement bar (leave empty to hide)</label><input value={data.announcementBar || ''} onChange={inp('announcementBar')} placeholder="e.g. Now booking stays for Q1 2027!" /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Tagline</label><input value={data.tagline || ''} onChange={inp('tagline')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Footer copyright note</label><input value={data.footerNote || ''} onChange={inp('footerNote')} /></div>
          </div>
          <ListEditor
            label="Social links"
            items={data.socialLinks}
            onChange={v => set('socialLinks', v)}
            emptyItem={{ label: '', url: 'https://' }}
            fields={[
              { key: 'label', label: 'Platform name', placeholder: 'Instagram' },
              { key: 'url', label: 'Profile URL', placeholder: 'https://instagram.com/...' }
            ]}
          />
        </div>
      )}

      {data && pageKey === 'home' && (
        <div className="stack">
          <p className="eyebrow">Hero section</p>
          <div className="cms-grid2">
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Hero heading</label><input value={data.heroTitle || ''} onChange={inp('heroTitle')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Hero subtitle</label><textarea rows={2} value={data.heroSubtitle || ''} onChange={inp('heroSubtitle')} /></div>
            <div className="field"><label>Hero tagline</label><input value={data.heroTagline || ''} onChange={inp('heroTagline')} /></div>
            <div className="field"><label>Hero sub-tagline</label><input value={data.heroSubtagline || ''} onChange={inp('heroSubtagline')} /></div>
            <div className="field"><label>Primary CTA label</label><input value={data.heroCtaLabel || ''} onChange={inp('heroCtaLabel')} /></div>
            <div className="field"><label>Hero image URL</label><input value={data.heroMediaUrl || ''} onChange={inp('heroMediaUrl')} placeholder="/uploads/... or https://..." /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Hero background video URL (optional MP4/WebM)</label><input value={data.heroVideoUrl || ''} onChange={inp('heroVideoUrl')} placeholder="/uploads/... or https://..." /></div>
          </div>

          <p className="eyebrow">Vision / introduction</p>
          <div className="cms-grid2">
            <div className="field"><label>Eyebrow label</label><input value={data.visionEyebrow || ''} onChange={inp('visionEyebrow')} /></div>
            <div className="field"><label>Heading</label><input value={data.visionHeading || ''} onChange={inp('visionHeading')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Paragraph 1</label><textarea rows={2} value={data.visionBody || ''} onChange={inp('visionBody')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Paragraph 2</label><textarea rows={2} value={data.visionBody2 || ''} onChange={inp('visionBody2')} /></div>
          </div>

          <ListEditor
            label="Unique Selling Points (USPs / Trust strip)"
            items={data.usps}
            onChange={v => set('usps', v)}
            emptyItem={{ title: '', description: '' }}
            fields={[
              { key: 'title', label: 'USP Title' },
              { key: 'description', label: 'Description', type: 'textarea', rows: 2, full: true }
            ]}
          />

          <p className="eyebrow">Key offerings section</p>
          <div className="cms-grid2">
            <div className="field"><label>Eyebrow</label><input value={data.offeringsEyebrow || ''} onChange={inp('offeringsEyebrow')} /></div>
            <div className="field"><label>Heading</label><input value={data.offeringsHeading || ''} onChange={inp('offeringsHeading')} /></div>
          </div>
          <ListEditor
            label="Key offerings"
            items={data.offerings}
            onChange={v => set('offerings', v)}
            emptyItem={{ title: '', description: '' }}
            fields={[
              { key: 'title', label: 'Title' },
              { key: 'description', label: 'Description', type: 'textarea', rows: 2, full: true }
            ]}
          />

          <ListEditor
            label="Popular destinations (cards & hero fallback slides)"
            items={data.destinations}
            onChange={v => set('destinations', v)}
            emptyItem={{ name: '', subtitle: '', tone: '#5a4a3d', imageUrl: '' }}
            fields={[
              { key: 'name', label: 'City / place name' },
              { key: 'subtitle', label: 'Short subtitle' },
              { key: 'tone', label: 'Fallback color (hex)', placeholder: '#3e6670' },
              { key: 'imageUrl', label: 'Image URL', placeholder: '/uploads/... or https://...' }
            ]}
          />

          <ListEditor
            label="How it works steps"
            items={data.steps}
            onChange={v => set('steps', v)}
            emptyItem={{ title: '', description: '' }}
            fields={[
              { key: 'title', label: 'Step title' },
              { key: 'description', label: 'Description', type: 'textarea', rows: 2, full: true }
            ]}
          />

          <p className="eyebrow">Bottom CTA banner</p>
          <div className="cms-grid2">
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Heading</label><input value={data.hostCtaHeading || ''} onChange={inp('hostCtaHeading')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Description</label><textarea rows={2} value={data.hostCtaBody || ''} onChange={inp('hostCtaBody')} /></div>
            <div className="field"><label>Button label</label><input value={data.hostCtaButton || ''} onChange={inp('hostCtaButton')} /></div>
            <div className="field"><label>Button link</label><input value={data.hostCtaLink || ''} onChange={inp('hostCtaLink')} placeholder="/register" /></div>
          </div>
        </div>
      )}

      {data && pageKey === 'about' && (
        <div className="stack">
          <div className="cms-grid2">
            <div className="field"><label>Eyebrow</label><input value={data.eyebrow || ''} onChange={inp('eyebrow')} /></div>
            <div className="field"><label>Main heading</label><input value={data.heading || ''} onChange={inp('heading')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Intro summary</label><textarea rows={2} value={data.intro || ''} onChange={inp('intro')} /></div>
            <div className="field"><label>Banner image URL</label><input value={data.bannerUrl || ''} onChange={inp('bannerUrl')} placeholder="/uploads/... or https://..." /></div>
            <div className="field"><label>Banner video URL</label><input value={data.bannerVideoUrl || ''} onChange={inp('bannerVideoUrl')} placeholder="/uploads/... or https://..." /></div>
            <div className="field"><label>Background heading</label><input value={data.backgroundHeading || ''} onChange={inp('backgroundHeading')} /></div>
            <div className="field" style={{ gridColumn: '1 / -1' }}><label>Background story</label><textarea rows={3} value={data.backgroundBody || ''} onChange={inp('backgroundBody')} /></div>
            <div className="field"><label>Mission title</label><input value={data.missionTitle || ''} onChange={inp('missionTitle')} /></div>
            <div className="field"><label>Vision title</label><input value={data.visionTitle || ''} onChange={inp('visionTitle')} /></div>
            <div className="field"><label>Mission statement</label><textarea rows={3} value={data.missionBody || ''} onChange={inp('missionBody')} /></div>
            <div className="field"><label>Vision statement</label><textarea rows={3} value={data.visionBody || ''} onChange={inp('visionBody')} /></div>
          </div>

          <ListEditor
            label="Achievements & stats"
            items={data.achievements}
            onChange={v => set('achievements', v)}
            emptyItem={{ metric: '', label: '' }}
            fields={[
              { key: 'metric', label: 'Metric (e.g. 120+)' },
              { key: 'label', label: 'Label' }
            ]}
          />

          <ListEditor
            label="Core values"
            items={data.values}
            onChange={v => set('values', v)}
            emptyItem={{ title: '', description: '' }}
            fields={[
              { key: 'title', label: 'Title' },
              { key: 'description', label: 'Description', type: 'textarea', rows: 2, full: true }
            ]}
          />

          <ListEditor
            label="Team members"
            items={data.team}
            onChange={v => set('team', v)}
            emptyItem={{ name: '', role: '', bio: '', imageUrl: '' }}
            fields={[
              { key: 'name', label: 'Name' },
              { key: 'role', label: 'Role / Title' },
              { key: 'imageUrl', label: 'Photo URL', placeholder: '/uploads/... or https://...' },
              { key: 'bio', label: 'Short bio', type: 'textarea', rows: 2, full: true }
            ]}
          />

          <ListEditor
            label="Company journey / milestones"
            items={data.journey}
            onChange={v => set('journey', v)}
            emptyItem={{ year: '', title: '', description: '' }}
            fields={[
              { key: 'year', label: 'Year', placeholder: '2026' },
              { key: 'title', label: 'Milestone title' },
              { key: 'description', label: 'Description', type: 'textarea', rows: 2, full: true }
            ]}
          />
        </div>
      )}

      {data && pageKey === 'contact' && (
        <div className="cms-grid2">
          <div className="field"><label>Eyebrow</label><input value={data.eyebrow || ''} onChange={inp('eyebrow')} /></div>
          <div className="field"><label>Heading</label><input value={data.heading || ''} onChange={inp('heading')} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Intro text</label><textarea rows={2} value={data.intro || ''} onChange={inp('intro')} /></div>
          <div className="field"><label>General email</label><input type="email" value={data.email || ''} onChange={inp('email')} /></div>
          <div className="field"><label>Support email</label><input type="email" value={data.supportEmail || ''} onChange={inp('supportEmail')} /></div>
          <div className="field"><label>Phone</label><input value={data.phone || ''} onChange={inp('phone')} /></div>
          <div className="field"><label>WhatsApp / secondary phone</label><input value={data.whatsapp || ''} onChange={inp('whatsapp')} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Business address</label><textarea rows={2} value={data.address || ''} onChange={inp('address')} /></div>
          <div className="field"><label>Support hours</label><input value={data.hours || ''} onChange={inp('hours')} /></div>
          <div className="field"><label>Banner image URL</label><input value={data.bannerUrl || ''} onChange={inp('bannerUrl')} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Support note</label><textarea rows={2} value={data.supportNote || ''} onChange={inp('supportNote')} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Map embed URL (optional iframe src)</label><input value={data.mapEmbedUrl || ''} onChange={inp('mapEmbedUrl')} placeholder="https://www.openstreetmap.org/export/embed.html?..." /></div>
        </div>
      )}

      {data && pageKey === 'legal' && (
        <div className="stack">
          <div className="cms-grid2">
            <div className="field"><label>Eyebrow</label><input value={data.eyebrow || ''} onChange={inp('eyebrow')} /></div>
            <div className="field"><label>Main heading</label><input value={data.heading || ''} onChange={inp('heading')} /></div>
            <div className="field"><label>Last updated date</label><input value={data.lastUpdated || ''} onChange={inp('lastUpdated')} placeholder="2026-12-31" /></div>
            <div className="field"><label>Legal contact email</label><input type="email" value={data.legalEmail || ''} onChange={inp('legalEmail')} /></div>
          </div>

          <div className="field"><label>Privacy section title</label><input value={data.privacyTitle || ''} onChange={inp('privacyTitle')} /></div>
          <ListEditor
            label="Privacy Policy clauses"
            items={data.privacySections}
            onChange={v => set('privacySections', v)}
            emptyItem={{ heading: '', body: '' }}
            fields={[
              { key: 'heading', label: 'Clause heading', full: true },
              { key: 'body', label: 'Clause body', type: 'textarea', rows: 3, full: true }
            ]}
          />

          <div className="field"><label>Terms section title</label><input value={data.termsTitle || ''} onChange={inp('termsTitle')} /></div>
          <ListEditor
            label="Terms of Service clauses"
            items={data.termsSections}
            onChange={v => set('termsSections', v)}
            emptyItem={{ heading: '', body: '' }}
            fields={[
              { key: 'heading', label: 'Clause heading', full: true },
              { key: 'body', label: 'Clause body', type: 'textarea', rows: 3, full: true }
            ]}
          />
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid var(--line)' }}>
        <button type="submit" className="btn dark" disabled={saving || !data}>
          <Save size={16} aria-hidden="true" /> {saving ? 'Saving...' : 'Save & Publish'}
        </button>
      </div>
    </form>
  );
}

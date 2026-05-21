'use client';

import { useEffect, useState } from 'react';

interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

interface Form {
  id: string;
  name: string;
  type: string;
  slug: string;
  fields: FormField[];
  status: string;
  createdAt: string;
  submissions?: Submission[];
}

interface Submission {
  id: string;
  responses: { primary?: string; fields?: Record<string, string> };
  metadata: { submitterName?: string; submitterEmail?: string };
  createdAt: string;
}

interface Project {
  id: string;
  name: string;
}

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

const FIELD_TYPES = ['text', 'email', 'textarea', 'select', 'rating'] as const;

const DEFAULT_CONTACT_FIELDS: FormField[] = [
  { id: crypto.randomUUID(), label: 'Name', type: 'text', required: true, placeholder: 'Your name' },
  { id: crypto.randomUUID(), label: 'Email', type: 'email', required: true, placeholder: 'you@example.com' },
  { id: crypto.randomUUID(), label: 'Message', type: 'textarea', required: true, placeholder: 'How can we help?' },
];

const DEFAULT_SURVEY_FIELDS: FormField[] = [
  { id: crypto.randomUUID(), label: 'Your feedback', type: 'textarea', required: true, placeholder: 'Tell us what you think...' },
];

export function FormsContent({ projects }: { projects: Project[] }) {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create form state
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<'contact' | 'survey'>('contact');
  const [fields, setFields] = useState<FormField[]>(DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f, id: crypto.randomUUID() })));
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [formAccent, setFormAccent] = useState('');
  const [formBg, setFormBg] = useState('');
  const [formText, setFormText] = useState('');
  const [dragging, setDragging] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [connectProjectId, setConnectProjectId] = useState(projects[0]?.id || '');
  const [connectName, setConnectName] = useState('');
  const [connectCreating, setConnectCreating] = useState(false);
  const [connectResult, setConnectResult] = useState<{ slug: string; name: string } | null>(null);
  const [connectError, setConnectError] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const fetchForms = async () => {
    const res = await fetch('/api/v1/forms');
    const data = await res.json();
    setForms(data);
    setLoading(false);
  };

  useEffect(() => { fetchForms(); }, []);

  const switchTemplate = (type: 'contact' | 'survey') => {
    setFormType(type);
    setFormName(type === 'contact' ? 'Contact Form' : 'Survey');
    const defaults = type === 'contact' ? DEFAULT_CONTACT_FIELDS : DEFAULT_SURVEY_FIELDS;
    setFields(defaults.map((f) => ({ ...f, id: crypto.randomUUID() })));
  };

  const addField = () => {
    if (fields.length >= 10) return;
    setFields([...fields, { id: crypto.randomUUID(), label: '', type: 'text', required: false, placeholder: '' }]);
  };

  const updateField = (index: number, updates: Partial<FormField>) => {
    const next = [...fields];
    next[index] = { ...next[index], ...updates };
    setFields(next);
  };

  const removeField = (index: number) => {
    if (fields.length <= 1) return;
    setFields(fields.filter((_, i) => i !== index));
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= fields.length) return;
    const next = [...fields];
    [next[index], next[newIndex]] = [next[newIndex], next[index]];
    setFields(next);
  };

  const extractColors = (imgSrc: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const buckets: Record<string, { r: number; g: number; b: number; count: number }> = {};
      for (let i = 0; i < data.length; i += 16) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue;
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        const key = `${qr},${qg},${qb}`;
        if (!buckets[key]) buckets[key] = { r: qr, g: qg, b: qb, count: 0 };
        buckets[key].count++;
      }
      const sorted = Object.values(buckets)
        .filter((b) => { const brightness = (b.r + b.g + b.b) / 3; return brightness > 30 && brightness < 235; })
        .sort((a, b) => b.count - a.count);
      const toHex = (c: { r: number; g: number; b: number }) =>
        '#' + [c.r, c.g, c.b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('');
      if (sorted.length > 0) setFormAccent(toHex(sorted[0]));
      if (sorted.length > 1) {
        const byBrightness = [...sorted].sort((a, b) => (b.r + b.g + b.b) - (a.r + a.g + a.b));
        const light = byBrightness[0];
        setFormBg(toHex({ r: Math.min(255, light.r + 200), g: Math.min(255, light.g + 200), b: Math.min(255, light.b + 200) }));
        const dark = byBrightness[byBrightness.length - 1];
        setFormText(toHex({ r: Math.max(0, dark.r - 60), g: Math.max(0, dark.g - 60), b: Math.max(0, dark.b - 60) }));
      }
    };
    img.src = imgSrc;
  };

  const handleLogoDrop = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setLogoPreview(src);
      extractColors(src);
    };
    reader.readAsDataURL(file);
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/v1/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.url) setLogoUrl(data.url);
    } catch {}
    setUploadingLogo(false);
  };

  const createForm = async () => {
    setCreateError('');
    if (!formName.trim()) { setCreateError('Name is required'); return; }
    if (!projectId) { setCreateError('Please select a project'); return; }
    if (fields.length === 0) { setCreateError('At least one field is required'); return; }
    const invalidField = fields.find((f) => !f.label.trim());
    if (invalidField) { setCreateError('All fields must have a label'); return; }

    setCreating(true);
    try {
      const res = await fetch('/api/v1/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          name: formName.trim(),
          type: formType,
          fields,
          logoUrl: logoUrl || undefined,
          formColors: (formAccent || formBg || formText) ? { accent: formAccent || undefined, bg: formBg || undefined, text: formText || undefined } : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowCreate(false);
        setFormName('');
        setFields(DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f, id: crypto.randomUUID() })));
        setFormType('contact');
        setLogoUrl('');
        setLogoPreview('');
        setFormAccent('');
        setFormBg('');
        setFormText('');
        fetchForms();
        loadFormDetail(data.id);
      } else {
        setCreateError(data.error || 'Failed to create form');
      }
    } catch {
      setCreateError('Failed to create form');
    }
    setCreating(false);
  };

  const loadFormDetail = async (id: string) => {
    setDetailLoading(true);
    const res = await fetch(`/api/v1/forms/${id}`);
    const data = await res.json();
    setSelectedForm(data);
    setDetailLoading(false);
  };

  const toggleStatus = async (form: Form) => {
    const newStatus = form.status === 'active' ? 'disabled' : 'active';
    await fetch(`/api/v1/forms/${form.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchForms();
    if (selectedForm?.id === form.id) loadFormDetail(form.id);
  };

  const deleteForm = async (id: string) => {
    if (!confirm('Delete this form?')) return;
    await fetch(`/api/v1/forms/${id}`, { method: 'DELETE' });
    setSelectedForm(null);
    fetchForms();
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  // Detail view
  if (selectedForm) {
    const formUrl = `${appUrl}/f/${selectedForm.slug}`;
    const webhookUrl = `${appUrl}/api/v1/forms/ingest/${selectedForm.slug}`;

    return (
      <div>
        <button
          onClick={() => setSelectedForm(null)}
          className="text-sm mb-4"
          style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          &larr; Back to Forms
        </button>

        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
          {selectedForm.name}
        </h1>

        <div className="flex items-center gap-3 mb-6">
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{
              background: selectedForm.status === 'active' ? '#22c55e20' : '#88888820',
              color: selectedForm.status === 'active' ? '#22c55e' : '#888',
            }}
          >
            {selectedForm.status === 'active' ? 'Active' : 'Disabled'}
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: '#6366f120', color: '#6366f1' }}
          >
            {selectedForm.type === 'contact' ? 'Contact' : 'Survey'}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Created {timeAgo(selectedForm.createdAt)}
          </span>
        </div>

        {detailLoading ? (
          <div className="card p-8 text-center" style={{ color: 'var(--text-muted)' }}>Loading...</div>
        ) : (
          <>
            <div className="card p-5 mb-4">
              <h3 className="text-sm font-semibold mb-3">Actions</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleStatus(selectedForm)}
                  className="text-sm px-4 py-2 rounded-lg"
                  style={{ background: 'var(--bg-secondary, #f0f0f0)', border: 'none', cursor: 'pointer' }}
                >
                  {selectedForm.status === 'active' ? 'Disable Form' : 'Enable Form'}
                </button>
                <button
                  onClick={() => deleteForm(selectedForm.id)}
                  className="text-sm px-4 py-2 rounded-lg"
                  style={{ background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="card p-5 mb-4">
              <h3 className="text-sm font-semibold mb-3">Share</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Direct Link</label>
                  <div className="flex gap-2 mt-1">
                    <input readOnly value={formUrl} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                    <button onClick={() => navigator.clipboard.writeText(formUrl)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
                  </div>
                </div>
                <div>
                  <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Embed Code</label>
                  <div className="flex gap-2 mt-1">
                    <input readOnly value={`<iframe src="${formUrl}" width="100%" height="500" frameborder="0"></iframe>`} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                    <button onClick={() => navigator.clipboard.writeText(`<iframe src="${formUrl}" width="100%" height="500" frameborder="0"></iframe>`)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
                  </div>
                </div>
                <div>
                  <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Webhook URL (for existing forms)</label>
                  <div className="flex gap-2 mt-1">
                    <input readOnly value={webhookUrl} className="text-sm flex-1 px-3 py-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)' }} />
                    <button onClick={() => navigator.clipboard.writeText(webhookUrl)} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
                  </div>
                  <p className="text-xs mt-2" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    POST any JSON to this URL. Auto-detects <code>name</code>, <code>email</code>, <code>message</code> fields. Example:
                  </p>
                  <pre className="text-xs mt-1 px-3 py-2 rounded-lg overflow-x-auto" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)', lineHeight: 1.6 }}>
{`curl -X POST ${webhookUrl} \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Jane","email":"jane@co.com","message":"Hello!"}'`}
                  </pre>
                </div>
              </div>
            </div>

            {selectedForm.submissions && selectedForm.submissions.length > 0 && (
              <div className="card p-5">
                <h3 className="text-sm font-semibold mb-3">Recent Submissions</h3>
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {selectedForm.submissions.map((sub) => (
                    <div key={sub.id} className="py-2" style={{ borderBottom: '1px solid var(--border-color, #eee)' }}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">
                          {sub.metadata?.submitterName || sub.metadata?.submitterEmail || 'Anonymous'}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{timeAgo(sub.createdAt)}</span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)', whiteSpace: 'pre-wrap', maxHeight: '60px', overflow: 'hidden' }}>
                        {sub.responses?.primary?.slice(0, 200)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // List view
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)' }}>Forms</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Create embeddable forms or wire existing ones to your inbox.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowConnect(false); setShowCreate(!showCreate); if (!showCreate) { setFormName('Contact Form'); switchTemplate('contact'); } }}
            className="text-sm px-4 py-2 rounded-lg font-medium"
            style={{ background: showCreate ? 'var(--bg-secondary, #f0f0f0)' : 'var(--accent, #9B7ED8)', color: showCreate ? 'inherit' : '#fff', border: 'none', cursor: 'pointer' }}
          >
            {showCreate ? 'Cancel' : 'Create Form'}
          </button>
          <button
            onClick={() => { setShowCreate(false); setShowConnect(!showConnect); }}
            className="text-sm px-4 py-2 rounded-lg font-medium"
            style={{ background: showConnect ? 'var(--bg-secondary, #f0f0f0)' : 'var(--bg-secondary, #f0f0f0)', border: showConnect ? '2px solid var(--accent, #9B7ED8)' : '2px solid transparent', cursor: 'pointer' }}
          >
            {showConnect ? 'Cancel' : 'Connect Existing Form'}
          </button>
        </div>
      </div>

      {showCreate && (
        <div className="card p-5 mb-6">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Project selector */}
            <div>
              <label className="text-sm font-medium">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm"
                style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none', background: 'var(--bg, #fff)', cursor: 'pointer' }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* Template type */}
            <div>
              <label className="text-sm font-medium">Template</label>
              <div className="flex gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => switchTemplate('contact')}
                  className="text-sm px-4 py-2 rounded-lg"
                  style={{
                    border: formType === 'contact' ? '2px solid var(--accent, #9B7ED8)' : '2px solid var(--border-color, #e0e0e0)',
                    background: formType === 'contact' ? 'var(--accent, #9B7ED8)10' : 'var(--bg, #fff)',
                    cursor: 'pointer',
                    fontWeight: formType === 'contact' ? 600 : 400,
                  }}
                >
                  Contact Form
                </button>
                <button
                  type="button"
                  onClick={() => switchTemplate('survey')}
                  className="text-sm px-4 py-2 rounded-lg"
                  style={{
                    border: formType === 'survey' ? '2px solid var(--accent, #9B7ED8)' : '2px solid var(--border-color, #e0e0e0)',
                    background: formType === 'survey' ? 'var(--accent, #9B7ED8)10' : 'var(--bg, #fff)',
                    cursor: 'pointer',
                    fontWeight: formType === 'survey' ? 600 : 400,
                  }}
                >
                  Survey
                </button>
              </div>
            </div>

            {/* Form name */}
            <div>
              <label className="text-sm font-medium">Form Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                maxLength={100}
                placeholder="My Contact Form"
                className="w-full mt-1 px-3 py-2 rounded-lg text-sm"
                style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none' }}
              />
            </div>

            {/* Fields editor */}
            <div>
              <label className="text-sm font-medium">Fields</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                {fields.map((field, i) => (
                  <div key={field.id} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'var(--bg-secondary, #f9f9f9)', border: '1px solid var(--border-color, #e8e8e8)' }}>
                    <div className="flex flex-col gap-0.5" style={{ flexShrink: 0 }}>
                      <button type="button" onClick={() => moveField(i, -1)} disabled={i === 0} className="text-xs" style={{ background: 'none', border: 'none', cursor: i === 0 ? 'default' : 'pointer', opacity: i === 0 ? 0.3 : 1, padding: 0 }}>&uarr;</button>
                      <button type="button" onClick={() => moveField(i, 1)} disabled={i === fields.length - 1} className="text-xs" style={{ background: 'none', border: 'none', cursor: i === fields.length - 1 ? 'default' : 'pointer', opacity: i === fields.length - 1 ? 0.3 : 1, padding: 0 }}>&darr;</button>
                    </div>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(i, { label: e.target.value })}
                      placeholder="Label"
                      className="flex-1 px-2 py-1 rounded text-sm"
                      style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none', minWidth: 0 }}
                    />
                    <select
                      value={field.type}
                      onChange={(e) => updateField(i, { type: e.target.value })}
                      className="text-xs px-2 py-1 rounded"
                      style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none', cursor: 'pointer', background: 'var(--bg, #fff)' }}
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                      <input type="checkbox" checked={field.required} onChange={(e) => updateField(i, { required: e.target.checked })} />
                      Req
                    </label>
                    {fields.length > 1 && (
                      <button type="button" onClick={() => removeField(i)} className="text-xs" style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px' }}>
                        &times;
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {fields.length < 10 && (
                <button type="button" onClick={addField} className="text-xs mt-2" style={{ color: 'var(--accent, #9B7ED8)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  + Add field
                </button>
              )}
            </div>

            {/* Logo & Branding */}
            <div>
              <label className="text-sm font-medium">Branding (optional)</label>
              <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Drop your logo to auto-extract colors, or set them manually.</p>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); const file = e.dataTransfer.files[0]; if (file) handleLogoDrop(file); }}
                onClick={() => { const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.onchange = (ev) => { const file = (ev.target as HTMLInputElement).files?.[0]; if (file) handleLogoDrop(file); }; input.click(); }}
                style={{
                  border: `2px dashed ${dragging ? 'var(--accent, #9B7ED8)' : 'var(--border-color, #e0e0e0)'}`,
                  borderRadius: '10px',
                  padding: logoPreview ? '12px' : '24px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: dragging ? 'var(--accent, #9B7ED8)10' : 'var(--bg-secondary, #f9f9f9)',
                  transition: 'all 0.15s ease',
                }}
              >
                {logoPreview ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img src={logoPreview} alt="Logo" style={{ maxHeight: '40px', maxWidth: '120px', objectFit: 'contain' }} />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div className="text-xs" style={{ color: uploadingLogo ? 'var(--text-muted)' : '#22c55e' }}>
                        {uploadingLogo ? 'Uploading...' : 'Logo ready'}
                      </div>
                    </div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setLogoPreview(''); setLogoUrl(''); setFormAccent(''); setFormBg(''); setFormText(''); }} className="text-xs" style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}>Remove</button>
                  </div>
                ) : (
                  <div>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ margin: '0 auto 8px', opacity: 0.4 }}>
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Drop logo here or click to browse</div>
                  </div>
                )}
              </div>
              {(formAccent || formBg || formText) && (
                <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Accent</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="color" value={formAccent || '#9B7ED8'} onChange={(e) => setFormAccent(e.target.value)} style={{ width: '28px', height: '28px', border: 'none', padding: 0, cursor: 'pointer', borderRadius: '6px' }} />
                      <input type="text" value={formAccent} onChange={(e) => setFormAccent(e.target.value)} className="text-xs px-2 py-1 rounded" style={{ width: '80px', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }} />
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Background</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="color" value={formBg || '#faf9f6'} onChange={(e) => setFormBg(e.target.value)} style={{ width: '28px', height: '28px', border: 'none', padding: 0, cursor: 'pointer', borderRadius: '6px' }} />
                      <input type="text" value={formBg} onChange={(e) => setFormBg(e.target.value)} className="text-xs px-2 py-1 rounded" style={{ width: '80px', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }} />
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Text</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="color" value={formText || '#1a1a1a'} onChange={(e) => setFormText(e.target.value)} style={{ width: '28px', height: '28px', border: 'none', padding: 0, cursor: 'pointer', borderRadius: '6px' }} />
                      <input type="text" value={formText} onChange={(e) => setFormText(e.target.value)} className="text-xs px-2 py-1 rounded" style={{ width: '80px', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }} />
                    </div>
                  </div>
                </div>
              )}
              {!logoPreview && !formAccent && (
                <button type="button" onClick={() => { setFormAccent('#9B7ED8'); setFormBg('#faf9f6'); setFormText('#1a1a1a'); }} className="text-xs mt-2" style={{ color: 'var(--accent, #9B7ED8)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  Set custom colors manually
                </button>
              )}
            </div>

            {createError && <div className="text-sm" style={{ color: '#dc2626' }}>{createError}</div>}

            <button
              onClick={createForm}
              disabled={creating}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer', opacity: creating ? 0.6 : 1 }}
            >
              {creating ? 'Creating...' : 'Create Form'}
            </button>
          </div>
        </div>
      )}

      {showConnect && (
        <div className="card p-5 mb-6">
          <h3 className="text-sm font-semibold mb-1">Connect an Existing Form</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Already have a form on your website? Give it a name, pick a project, and we&apos;ll give you the code to wire it up. Submissions appear in your inbox.
          </p>

          {connectResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="p-3 rounded-lg" style={{ background: '#22c55e10', border: '1px solid #22c55e30' }}>
                <div className="text-sm font-medium" style={{ color: '#22c55e' }}>Connected! Here&apos;s how to wire &ldquo;{connectResult.name}&rdquo;</div>
              </div>

              <div>
                <label className="text-xs font-semibold">Webhook URL</label>
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Use this in Typeform, Jotform, Webflow, Framer, or any tool with webhook support.</p>
                <div className="flex gap-2 mt-1">
                  <input readOnly value={`${appUrl}/api/v1/forms/ingest/${connectResult.slug}`} className="text-xs flex-1 px-2 py-1.5 rounded" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)', fontFamily: 'monospace' }} />
                  <button onClick={() => navigator.clipboard.writeText(`${appUrl}/api/v1/forms/ingest/${connectResult.slug}`)} className="text-xs px-3 py-1.5 rounded" style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}>Copy</button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">HTML Form Action</label>
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Point your form&apos;s action attribute to this URL.</p>
                <pre className="text-xs px-3 py-2 rounded-lg overflow-x-auto" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)', lineHeight: 1.8 }}>
{`<form action="${appUrl}/api/v1/forms/ingest/${connectResult.slug}"
      method="POST">
  <input name="name" placeholder="Name" />
  <input name="email" type="email" placeholder="Email" />
  <textarea name="message" placeholder="Message"></textarea>
  <button type="submit">Send</button>
</form>`}
                </pre>
              </div>

              <div>
                <label className="text-xs font-semibold">JavaScript / Fetch</label>
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Add this to your existing form&apos;s submit handler.</p>
                <pre className="text-xs px-3 py-2 rounded-lg overflow-x-auto" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)', lineHeight: 1.8 }}>
{`fetch("${appUrl}/api/v1/forms/ingest/${connectResult.slug}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: formData.name,
    email: formData.email,
    message: formData.message
  })
});`}
                </pre>
              </div>

              <div>
                <label className="text-xs font-semibold">cURL</label>
                <pre className="text-xs px-3 py-2 rounded-lg overflow-x-auto" style={{ background: 'var(--bg-secondary, #f5f5f5)', border: '1px solid var(--border-color, #e0e0e0)', lineHeight: 1.8 }}>
{`curl -X POST ${appUrl}/api/v1/forms/ingest/${connectResult.slug} \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Jane","email":"jane@co.com","message":"Hello!"}'`}
                </pre>
              </div>

              <p className="text-xs" style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>
                We auto-detect <code style={{ fontSize: '11px', background: 'var(--bg-secondary, #f5f5f5)', padding: '1px 4px', borderRadius: '3px' }}>name</code>, <code style={{ fontSize: '11px', background: 'var(--bg-secondary, #f5f5f5)', padding: '1px 4px', borderRadius: '3px' }}>email</code>, and <code style={{ fontSize: '11px', background: 'var(--bg-secondary, #f5f5f5)', padding: '1px 4px', borderRadius: '3px' }}>message</code> fields. Any other fields in your payload are captured too.
              </p>

              <button
                onClick={() => { setConnectResult(null); setConnectName(''); setShowConnect(false); }}
                className="text-sm px-4 py-2 rounded-lg font-medium"
                style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                Done
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="text-sm font-medium">Project</label>
                <select
                  value={connectProjectId}
                  onChange={(e) => setConnectProjectId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg text-sm"
                  style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none', background: 'var(--bg, #fff)', cursor: 'pointer' }}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Connection Name</label>
                <input
                  type="text"
                  value={connectName}
                  onChange={(e) => setConnectName(e.target.value)}
                  maxLength={100}
                  placeholder="e.g. Website Contact Form, Typeform Survey"
                  className="w-full mt-1 px-3 py-2 rounded-lg text-sm"
                  style={{ border: '1px solid var(--border-color, #e0e0e0)', outline: 'none' }}
                />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>A label so you can identify this connection in your inbox.</span>
              </div>

              {connectError && <div className="text-sm" style={{ color: '#dc2626' }}>{connectError}</div>}

              <button
                onClick={async () => {
                  if (!connectName.trim()) { setConnectError('Name is required'); return; }
                  if (!connectProjectId) { setConnectError('Please select a project'); return; }
                  setConnectError('');
                  setConnectCreating(true);
                  try {
                    const res = await fetch('/api/v1/forms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ projectId: connectProjectId, name: connectName.trim(), type: 'contact' }),
                    });
                    const data = await res.json();
                    if (res.ok) {
                      setConnectResult({ slug: data.slug, name: data.name });
                      fetchForms();
                    } else {
                      setConnectError(data.error || 'Failed to create connection');
                    }
                  } catch {
                    setConnectError('Failed to create connection');
                  }
                  setConnectCreating(false);
                }}
                disabled={connectCreating}
                className="text-sm px-4 py-2 rounded-lg font-medium"
                style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer', opacity: connectCreating ? 0.6 : 1 }}
              >
                {connectCreating ? 'Setting up...' : 'Get Connection Code'}
              </button>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="card p-8 text-center" style={{ color: 'var(--text-muted)' }}>Loading...</div>
      ) : forms.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3" style={{ opacity: 0.3 }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
              <rect x="8" y="4" width="32" height="40" rx="4" stroke="var(--text-muted)" strokeWidth="2" />
              <path d="M16 16h16M16 24h16M16 32h10" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Get started with forms</h2>
          <p className="text-sm max-w-sm mx-auto mb-4" style={{ color: 'var(--text-muted)' }}>
            Create an embeddable form or wire an existing one to your inbox.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => { setShowConnect(false); setShowCreate(true); setFormName('Contact Form'); switchTemplate('contact'); }}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--accent, #9B7ED8)', color: '#fff', border: 'none', cursor: 'pointer' }}
            >
              Create Form
            </button>
            <button
              onClick={() => { setShowCreate(false); setShowConnect(true); }}
              className="text-sm px-4 py-2 rounded-lg font-medium"
              style={{ background: 'var(--bg-secondary, #f0f0f0)', border: '2px solid var(--border-color, #e0e0e0)', cursor: 'pointer' }}
            >
              Connect Existing Form
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {forms.map((form) => (
            <button
              key={form.id}
              onClick={() => loadFormDetail(form.id)}
              className="card p-4 text-left w-full"
              style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div>
                <div className="text-sm font-medium">{form.name}</div>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: form.status === 'active' ? '#22c55e20' : '#88888820',
                      color: form.status === 'active' ? '#22c55e' : '#888',
                    }}
                  >
                    {form.status === 'active' ? 'Active' : 'Disabled'}
                  </span>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: '#6366f120', color: '#6366f1' }}
                  >
                    {form.type === 'contact' ? 'Contact' : 'Survey'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {timeAgo(form.createdAt)}
                  </span>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ opacity: 0.3, flexShrink: 0 }}>
                <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

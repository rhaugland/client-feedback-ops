'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

interface FormData {
  id: string;
  name: string;
  type: string;
  slug: string;
  fields: FormField[];
  logoUrl: string | null;
  formColors: { accent?: string; bg?: string; text?: string } | null;
  brandColors: { primary?: string; secondary?: string } | null;
}

export default function PublicFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const [form, setForm] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/forms/public/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setForm(data);
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load form');
        setLoading(false);
      });
  }, [slug]);

  const handleSubmit = async () => {
    if (!form) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/forms/public/${slug}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmitted(true);
      } else {
        setError(data.error || 'Failed to submit');
      }
    } catch {
      setError('Failed to submit');
    }
    setSubmitting(false);
  };

  const accent = form?.formColors?.accent || form?.brandColors?.primary || '#f05324';
  const bgColor = form?.formColors?.bg || '#faf9f6';
  const textColor = form?.formColors?.text || '#1a1a1a';

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf9f6', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ color: '#999', fontSize: '14px' }}>Loading...</div>
      </div>
    );
  }

  if (error && !form) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf9f6', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px', opacity: 0.3 }}>?</div>
          <div style={{ color: '#666', fontSize: '14px' }}>{error}</div>
        </div>
      </div>
    );
  }

  if (!form) return null;

  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', background: bgColor, fontFamily: 'system-ui, -apple-system, sans-serif', padding: '40px 16px' }}>
        <div style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'center', paddingTop: '80px' }}>
          {form.logoUrl && (
            <div style={{ marginBottom: '20px' }}>
              <img src={form.logoUrl} alt="" style={{ maxHeight: '48px', maxWidth: '160px', objectFit: 'contain', margin: '0 auto' }} />
            </div>
          )}
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>&#10003;</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: textColor, marginBottom: '8px' }}>Thank you!</h2>
          <p style={{ fontSize: '14px', color: '#888' }}>Your response has been submitted.</p>
        </div>
        <div style={{ textAlign: 'center', marginTop: '32px', fontSize: '11px', color: '#ccc' }}>
          Powered by Isotropic
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: bgColor, fontFamily: 'system-ui, -apple-system, sans-serif', padding: '40px 16px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        {form.logoUrl && (
          <div style={{ marginBottom: '20px' }}>
            <img src={form.logoUrl} alt="" style={{ maxHeight: '48px', maxWidth: '160px', objectFit: 'contain' }} />
          </div>
        )}

        <h1 style={{ fontSize: '22px', fontWeight: 700, color: textColor, marginBottom: '24px', lineHeight: 1.3 }}>
          {form.name}
        </h1>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          {form.fields.map((field) => (
            <div key={field.id}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: textColor, display: 'block', marginBottom: '6px' }}>
                {field.label}
                {field.required && <span style={{ color: accent, marginLeft: '4px' }}>*</span>}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  value={values[field.id] || ''}
                  onChange={(e) => setValues({ ...values, [field.id]: e.target.value })}
                  placeholder={field.placeholder}
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e0e0e0',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    outline: 'none',
                    resize: 'vertical',
                    color: textColor,
                    background: '#fff',
                    boxSizing: 'border-box',
                  }}
                />
              ) : field.type === 'select' ? (
                <select
                  value={values[field.id] || ''}
                  onChange={(e) => setValues({ ...values, [field.id]: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e0e0e0',
                    fontSize: '14px',
                    outline: 'none',
                    color: values[field.id] ? textColor : '#999',
                    background: '#fff',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="">{field.placeholder || 'Select...'}</option>
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : field.type === 'rating' ? (
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setValues({ ...values, [field.id]: String(n) })}
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '8px',
                        border: values[field.id] === String(n) ? `2px solid ${accent}` : '2px solid #e0e0e0',
                        background: values[field.id] === String(n) ? accent + '15' : '#fff',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 600,
                        color: values[field.id] === String(n) ? accent : textColor,
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type={field.type === 'email' ? 'email' : 'text'}
                  value={values[field.id] || ''}
                  onChange={(e) => setValues({ ...values, [field.id]: e.target.value })}
                  placeholder={field.placeholder}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e0e0e0',
                    fontSize: '14px',
                    outline: 'none',
                    color: textColor,
                    background: '#fff',
                    boxSizing: 'border-box',
                  }}
                />
              )}
            </div>
          ))}
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: '10px',
            border: 'none',
            background: accent,
            color: '#fff',
            fontSize: '15px',
            fontWeight: 600,
            cursor: submitting ? 'default' : 'pointer',
            opacity: submitting ? 0.7 : 1,
            transition: 'all 0.15s ease',
          }}
        >
          {submitting ? 'Submitting...' : 'Submit'}
        </button>

        {error && (
          <div style={{ color: '#e53e3e', fontSize: '13px', marginTop: '12px', textAlign: 'center' }}>{error}</div>
        )}

        <div style={{ textAlign: 'center', marginTop: '32px', fontSize: '11px', color: '#ccc' }}>
          Powered by Isotropic
        </div>
      </div>
    </div>
  );
}

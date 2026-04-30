'use client';

import { useState, useRef, useCallback } from 'react';

interface BrandingBarProps {
  logoUrl: string | null;
  brandColors: { primary: string; secondary: string; bg?: string; text?: string } | null;
}

function extractColors(img: HTMLImageElement): { primary: string; secondary: string; bg: string; text: string } {
  const canvas = document.createElement('canvas');
  const size = 64;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  // Collect non-white, non-black, non-transparent pixels
  const colorBuckets: Record<string, { r: number; g: number; b: number; count: number }> = {};

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 128) continue; // skip transparent

    // Skip near-white and near-black
    const brightness = (r + g + b) / 3;
    if (brightness > 240 || brightness < 15) continue;

    // Quantize to reduce similar colors
    const qr = Math.round(r / 32) * 32;
    const qg = Math.round(g / 32) * 32;
    const qb = Math.round(b / 32) * 32;
    const key = `${qr},${qg},${qb}`;

    if (!colorBuckets[key]) colorBuckets[key] = { r: 0, g: 0, b: 0, count: 0 };
    colorBuckets[key].r += r;
    colorBuckets[key].g += g;
    colorBuckets[key].b += b;
    colorBuckets[key].count++;
  }

  const sorted = Object.values(colorBuckets).sort((a, b) => b.count - a.count);

  const toHex = (bucket: typeof sorted[0]) => {
    const r = Math.round(bucket.r / bucket.count);
    const g = Math.round(bucket.g / bucket.count);
    const b = Math.round(bucket.b / bucket.count);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  };

  const primary = sorted[0] ? toHex(sorted[0]) : '#1A7F6D';
  // Pick a secondary that's visually different from primary
  let secondary = primary;
  for (let i = 1; i < sorted.length; i++) {
    const hex = toHex(sorted[i]);
    if (hex !== primary) { secondary = hex; break; }
  }

  return { primary, secondary, bg: '#ffffff', text: '#1a1a1a' };
}

export function BrandingBar({ logoUrl: initialLogo, brandColors: initialColors }: BrandingBarProps) {
  const [logoUrl, setLogoUrl] = useState(initialLogo);
  const [colors, setColors] = useState(initialColors);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showBanner, setShowBanner] = useState(!initialLogo);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;

    setUploading(true);

    // Extract colors from the image
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const extracted = await new Promise<ReturnType<typeof extractColors>>((resolve) => {
      img.onload = () => resolve(extractColors(img));
      img.src = url;
    });

    // Upload to server
    const form = new FormData();
    form.append('logo', file);
    form.append('colors', JSON.stringify(extracted));

    try {
      const res = await fetch('/api/v1/projects/branding', { method: 'POST', body: form });
      if (res.ok) {
        const data = await res.json();
        setLogoUrl(data.logoUrl);
        setColors(extracted);
        setShowBanner(false);
        // Apply colors to page immediately
        applyBrandColors(extracted);
        // Full reload to update everything including widget preview
        window.location.reload();
      }
    } finally {
      setUploading(false);
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleRemove = async () => {
    await fetch('/api/v1/projects/branding', { method: 'DELETE' });
    setLogoUrl(null);
    setColors(null);
    setShowBanner(true);
    window.location.reload();
  };

  if (!showBanner && logoUrl) return null;

  return (
    <div
      className="mb-6"
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <div
        className="card p-4 transition-all"
        style={{
          border: dragging ? '2px dashed var(--accent)' : '2px dashed var(--border)',
          background: dragging ? 'var(--accent-light)' : 'transparent',
          cursor: 'pointer',
          textAlign: 'center',
        }}
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        {uploading ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Extracting your brand colors...
          </p>
        ) : (
          <>
            <div className="text-2xl mb-1">{'\u{1F3A8}'}</div>
            <p className="text-sm font-semibold">Make it yours</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Drop your logo here or click to upload — we&apos;ll pull your brand colors automatically
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function BrandLogo({ logoUrl, onRemove }: { logoUrl: string; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-2 group relative">
      <img
        src={logoUrl}
        alt="Your logo"
        style={{ height: 28, width: 'auto', objectFit: 'contain', borderRadius: 4 }}
      />
      <button
        onClick={(e) => { e.preventDefault(); onRemove(); }}
        className="text-xs rounded-full"
        style={{
          background: 'var(--bg)',
          border: '1px solid var(--border)',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          padding: '2px 6px',
          fontSize: 10,
          opacity: 0,
          transition: 'opacity 0.15s',
        }}
        onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
        onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0'; }}
      >
        {'\u2715'}
      </button>
    </div>
  );
}

function applyBrandColors(colors: { primary: string; secondary?: string }) {
  document.documentElement.style.setProperty('--accent', colors.primary);
  if (colors.secondary) {
    document.documentElement.style.setProperty('--accent-secondary', colors.secondary);
  }
  // Light accent variant
  document.documentElement.style.setProperty('--accent-light', colors.primary + '12');
}

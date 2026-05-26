'use client';

import { useState } from 'react';

export function BrandLogoWrapper({ logoUrl }: { logoUrl: string }) {
  const [hovering, setHovering] = useState(false);

  async function handleRemove() {
    await fetch('/api/v1/projects/branding', { method: 'DELETE' });
    window.location.reload();
  }

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <img
        src={logoUrl}
        alt="Your logo"
        style={{ height: 28, width: 'auto', maxWidth: 100, objectFit: 'contain', borderRadius: 4 }}
      />
      {hovering && (
        <button
          onClick={handleRemove}
          className="absolute"
          style={{
            top: -6,
            right: -6,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: 'var(--pill-red-text)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            fontSize: 9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1,
          }}
        >
          {'\u2715'}
        </button>
      )}
      <div
        style={{
          width: 1,
          height: 20,
          background: 'var(--border)',
          marginLeft: 12,
        }}
      />
    </div>
  );
}

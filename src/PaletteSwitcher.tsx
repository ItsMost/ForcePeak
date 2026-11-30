import { useEffect, useState, type CSSProperties } from 'react';

// Trial-only floating picker for comparing brand palettes on the live app.
// The choice is saved per browser (localStorage) and applied as <html data-palette="…">.
const PALETTES = [
  { id: 'orange', label: 'Orange', hex: '#f97316' },
  { id: 'royal', label: 'Royal blue', hex: '#2f5bea' },
  { id: 'teal', label: 'Teal', hex: '#14b8a6' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'crimson', label: 'Crimson', hex: '#f43f5e' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
] as const;

const KEY = 'forcepeak_palette';

function apply(id: string) {
  document.documentElement.setAttribute('data-palette', id);
  const hex = PALETTES.find((p) => p.id === id)?.hex;
  if (hex) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', hex);
}

// Apply before first paint so there is no orange flash.
try {
  apply(localStorage.getItem(KEY) || 'orange');
} catch {
  /* storage blocked: keep default */
}

export default function PaletteSwitcher() {
  const [current, setCurrent] = useState(() => {
    try {
      return localStorage.getItem(KEY) || 'orange';
    } catch {
      return 'orange';
    }
  });
  const [open, setOpen] = useState(true);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    apply(current);
    try {
      localStorage.setItem(KEY, current);
    } catch {
      /* ignore */
    }
  }, [current]);

  useEffect(() => {
    const obs = new MutationObserver(() => setIsDark(document.documentElement.classList.contains('dark')));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const toggleMode = () => {
    // The app reads this key on load (useDarkMode), so save and reload to keep both in sync.
    localStorage.setItem('forcepeak_theme', isDark ? 'light' : 'dark');
    window.location.reload();
  };

  const box: CSSProperties = {
    position: 'fixed',
    left: 12,
    bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)',
    zIndex: 9999,
    background: isDark ? '#111726' : '#ffffff',
    color: isDark ? '#e2e8f0' : '#0f172a',
    border: `1px solid ${isDark ? '#1c2436' : '#e2e8f0'}`,
    borderRadius: 16,
    boxShadow: '0 8px 24px rgba(15,23,42,0.15)',
    fontFamily: 'Outfit, system-ui, sans-serif',
    fontSize: 13,
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Open palette picker"
        style={{ ...box, width: 44, height: 44, padding: 0, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
      >
        <span style={{ width: 20, height: 20, borderRadius: 999, background: PALETTES.find((p) => p.id === current)?.hex }} />
      </button>
    );
  }

  return (
    <div style={{ ...box, padding: 12, width: 196 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong style={{ fontWeight: 600 }}>Palette</strong>
        <button onClick={() => setOpen(false)} aria-label="Minimize" style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
          ×
        </button>
      </div>
      <div style={{ display: 'grid', gap: 4 }}>
        {PALETTES.map((p) => (
          <button
            key={p.id}
            onClick={() => setCurrent(p.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '6px 8px',
              borderRadius: 10,
              border: `1px solid ${current === p.id ? p.hex : 'transparent'}`,
              background: current === p.id ? `${p.hex}1a` : 'transparent',
              color: 'inherit',
              cursor: 'pointer',
              textAlign: 'left',
              fontFamily: 'inherit',
              fontSize: 13,
            }}
          >
            <span style={{ width: 18, height: 18, borderRadius: 999, background: p.hex, flexShrink: 0 }} />
            {p.label}
          </button>
        ))}
      </div>
      <button
        onClick={toggleMode}
        style={{
          marginTop: 8,
          width: '100%',
          padding: '7px 8px',
          borderRadius: 10,
          border: `1px solid ${isDark ? '#1c2436' : '#e2e8f0'}`,
          background: 'transparent',
          color: 'inherit',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 13,
        }}
      >
        {isDark ? 'Switch to light' : 'Switch to dark'}
      </button>
    </div>
  );
}

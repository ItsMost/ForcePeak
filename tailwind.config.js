/** @type {import('tailwindcss').Config} */

// Design tokens: values live as CSS variables in src/index.css (light on :root, dark on .dark),
// so one class like `bg-pf-card` works in both themes. Use these for new UI instead of raw slate-*.
const token = (name) => `rgb(var(--pf-c-${name}) / <alpha-value>)`;
const accent = Object.fromEntries(
  [50, 100, 200, 300, 350, 400, 500, 600, 700, 800, 900, 950].map((n) => [n, `rgb(var(--acc-${n}) / <alpha-value>)`]),
);

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'Cairo', 'system-ui', 'sans-serif'],
        num: ['"Space Grotesk"', 'Manrope', 'sans-serif'],
      },
      colors: {
        pf: {
          bg: token('bg'),
          surface: token('surface'),
          card: token('card'),
          elevated: token('elevated'),
          border: token('border'),
          'text-primary': token('text-primary'),
          'text-secondary': token('text-secondary'),
          'text-muted': token('text-muted'),
          accent: token('accent'),
          success: token('success'),
          warning: token('warning'),
          danger: token('danger'),
          info: token('info'),
        },
        // Black-and-white redesign: slate is pure neutral grey, and the old accent hues
        // (orange / blue / indigo / sky) read CSS variables that resolve to greys (see src/index.css).
        slate: {
          50: '#fafafa', 100: '#f5f5f5', 150: '#efefef', 200: '#e5e5e5', 250: '#dcdcdc', 300: '#d4d4d4',
          350: '#bcbcbc', 400: '#a3a3a3', 450: '#8b8b8b', 500: '#737373', 550: '#626262', 600: '#525252',
          650: '#4a4a4a', 700: '#404040', 750: '#333333', 800: '#262626', 850: '#1c1c1c', 900: '#171717', 950: '#0a0a0a',
        },
        orange: accent, blue: accent, indigo: accent, sky: accent,
        violet: { 650: '#7531e3', 750: '#6425c8' },
        amber: { 450: '#f8af18', 650: '#c76508' },
        red: { 650: '#cb2121' },
      },
      spacing: {
        0.2: '0.05rem',
        4.5: '1.125rem',
        6.5: '1.625rem',
      },
    },
  },
  plugins: [],
};

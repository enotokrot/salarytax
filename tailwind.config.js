/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        heading: ['Sora', 'sans-serif'],
        body: ['"Noto Sans Hebrew"', 'sans-serif'],
      },
      colors: {
        ink: '#0f1117',
        surface: '#1a1d27',
        card: '#1f2335',
        gold: '#f0a500',
        teal: '#00d4aa',
        success: '#22c55e',
        danger: '#ef4444',
        warning: '#f59e0b',
        text: '#f0f0f0',
        muted: '#9ca3af',
      },
      boxShadow: {
        ambient: '0 0 0 1px rgba(255,255,255,0.06)',
      },
      keyframes: {
        rise: {
          '0%': { opacity: 0, transform: 'translateY(12px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
      animation: {
        rise: 'rise 500ms ease-out both',
      },
    },
  },
  plugins: [],
};

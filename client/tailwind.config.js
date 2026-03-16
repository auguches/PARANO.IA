/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          50: '#f8fafc',
          100: '#1e1e2e',
          200: '#181825',
          300: '#131320',
          400: '#0e0e1a',
          500: '#0a0a14',
          600: '#06060e',
          700: '#030308',
          800: '#010104',
          900: '#000000',
        },
        neon: {
          purple: '#a78bfa',
          pink: '#f472b6',
          blue: '#60a5fa',
          green: '#34d399',
          orange: '#fb923c',
          red: '#f87171',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(167, 139, 250, 0.5)' },
          '100%': { boxShadow: '0 0 20px rgba(167, 139, 250, 0.8), 0 0 40px rgba(244, 114, 182, 0.3)' },
        },
      },
    },
  },
  plugins: [],
};

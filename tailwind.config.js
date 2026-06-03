/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Consistent color language used across every lesson.
        ink: {
          DEFAULT: '#0f172a', // slate-900 — primary text / dark surfaces
          soft: '#334155',
        },
        surface: {
          DEFAULT: '#ffffff',
          muted: '#f8fafc',
          sunken: '#f1f5f9',
        },
        // Semantic block states.
        valid: {
          DEFAULT: '#10b981', // emerald-500
          soft: '#d1fae5',
          ring: '#34d399',
        },
        invalid: {
          DEFAULT: '#ef4444', // red-500
          soft: '#fee2e2',
          ring: '#f87171',
        },
        mining: {
          DEFAULT: '#f59e0b', // amber-500
          soft: '#fef3c7',
          ring: '#fbbf24',
        },
        brand: {
          DEFAULT: '#6366f1', // indigo-500 — playful accent
          deep: '#4f46e5',
          soft: '#e0e7ff',
        },
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'monospace'],
      },
      keyframes: {
        'pulse-mine': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'pulse-mine': 'pulse-mine 0.9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

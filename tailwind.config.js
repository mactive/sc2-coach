/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        protoss: {
          gold: '#eab308',
          amber: '#f59e0b',
          cyan: '#22d3ee',
          teal: '#06b6d4',
          navy: '#090e1a',
          panel: '#0f172a',
          border: '#1e293b',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};

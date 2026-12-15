export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          main: '#08060D',
          secondary: '#0D0915',
          card: '#14101F',
          'card-hover': '#1B1429',
          border: '#2A2038',
          'border-light': '#4C376B',
        },
        sidebar: {
          bg: '#0D0915',
          hover: '#1A1224',
          active: '#2A1747',
        },
        brand: {
          purple: '#8B5CF6',
          'purple-bright': '#A855F7',
          pink: '#DB2777',
          'pink-bright': '#EC4899',
          50: '#FAF5FF',
          100: '#F3E8FF',
          200: '#E9D5FF',
          300: '#D8B4FE',
          400: '#C084FC',
          500: '#A855F7',
          600: '#8B5CF6',
          700: '#7E22CE',
          800: '#6B21A8',
          900: '#2A1747',
          950: '#0D0915',
        },
        text: {
          primary: '#F8FAFC',
          secondary: '#B4B4C0',
          muted: '#9494A6',
        },
        semantic: {
          income: '#34D399',
          expense: '#FB7185',
          warning: '#FBBF24',
          info: '#22D3EE',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        card: '0 4px 12px -2px rgba(0, 0, 0, 0.5), 0 2px 6px -2px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 10px 25px -4px rgba(139, 92, 246, 0.14), 0 6px 12px -3px rgba(0, 0, 0, 0.6)',
        'glow-purple': '0 0 20px -3px rgba(139, 92, 246, 0.3)',
        'glow-pink': '0 0 20px -3px rgba(219, 39, 119, 0.3)',
      },
    },
  },
  plugins: [],
};

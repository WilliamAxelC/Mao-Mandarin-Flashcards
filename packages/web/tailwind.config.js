/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      opacity: {
        '2': '0.02',
        '3': '0.03',
        '4': '0.04',
        '5': '0.05',
        '6': '0.06',
        '7': '0.07',
        '8': '0.08',
        '10': '0.10',
        '12': '0.12',
        '15': '0.15',
      },
      colors: {
        temple: {
          red: {
            50: '#FDF3F1',
            100: '#FBE4E0',
            200: '#F6CAC3',
            300: '#EE9D92',
            400: '#E16757',
            500: '#C73B29', // Cinnabar Red (朱砂)
            600: '#B02B1A',
            700: '#942013',
            800: '#7A1B11',
            900: '#651A12',
            950: '#390A06',
          },
          gold: {
            50: '#FCF8EC',
            100: '#F8EECF',
            200: '#F1DA9A',
            300: '#E7C15F',
            400: '#DBA733',
            500: '#C59223', // Imperial Gilded Gold (赤金)
            600: '#AA7519',
            700: '#875616',
            800: '#704618',
            900: '#5E3B18',
            950: '#371F0A',
          },
          jade: {
            50: '#F0F8F4',
            100: '#DCEFE4',
            200: '#BCDFCC',
            300: '#90C7AC',
            400: '#5FA987',
            500: '#3D8C69', // Celadon Jade (青玉/翡翠)
            600: '#2D7053',
            700: '#255A43',
            800: '#204837',
            900: '#1C3D2F',
            950: '#0D221A',
          },
          paper: {
            50: '#FAF8F3', // Warm Rice Paper Canvas (宣纸)
            100: '#F4EFE5', // Card Surface
            200: '#E9DFCE', // Subtle Borders
            300: '#DACAB3', // Active Borders
            400: '#C4B196',
            500: '#A79172',
            600: '#877257',
            700: '#665541', // Secondary Ink
            800: '#42372A',
            900: '#231E18', // Deep Calligraphy Ink (徽墨)
            950: '#13100C',
          },
          night: {
            50: '#F0F3F7',
            100: '#D9E0EB',
            200: '#B0C0D4',
            300: '#819BB8',
            400: '#567597',
            500: '#375475',
            600: '#283E58',
            700: '#1D2E42',
            800: '#152130', // Elevated Dark Surface
            900: '#0E1622', // Dark Card
            950: '#070B11', // Lacquered Obsidian Canvas (玄墨)
          },
        },
        mao: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
        crimson: {
          50: '#fff1f2',
          100: '#ffe4e6',
          200: '#fecdd3',
          300: '#fda4af',
          400: '#fb7185',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
          800: '#9f1239',
          900: '#881337',
        },
        jade: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        montserrat: ['"Montserrat Alternates"', 'sans-serif'],
        chinese: ['"Noto Serif SC"', '"Noto Sans SC"', '"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"', 'serif'],
        handwriting: ['"Ma Shan Zheng"', '"ZCOOL KuaiLe"', 'cursive', 'sans-serif'],
      },
      boxShadow: {
        'temple-sm': '0 2px 8px -2px rgba(35, 30, 24, 0.08), 0 1px 3px -1px rgba(197, 146, 35, 0.06)',
        'temple-md': '0 8px 20px -4px rgba(35, 30, 24, 0.12), 0 2px 6px -2px rgba(199, 59, 41, 0.08)',
        'temple-lg': '0 16px 32px -6px rgba(35, 30, 24, 0.16), 0 4px 12px -2px rgba(197, 146, 35, 0.12)',
        'temple-dark-md': '0 8px 24px -4px rgba(0, 0, 0, 0.6), 0 2px 8px -2px rgba(225, 103, 87, 0.15)',
        'seal-glow': '0 0 20px -2px rgba(199, 59, 41, 0.4)',
        'gold-glow': '0 0 20px -2px rgba(197, 146, 35, 0.35)',
        'card-3d': '0 20px 30px -10px rgba(45, 35, 25, 0.15), 0 10px 15px -5px rgba(197, 146, 35, 0.08)',
        'card-dark': '0 20px 35px -10px rgba(0, 0, 0, 0.7), 0 10px 15px -5px rgba(225, 103, 87, 0.2)',
      },
      animation: {
        'bounce-soft': 'bounceSoft 2s infinite ease-in-out',
        'pulse-glow': 'pulseGlow 2.5s infinite ease-in-out',
        'float': 'float 3s ease-in-out infinite',
        'sway': 'sway 4s ease-in-out infinite',
        'sway-slow': 'sway 6s ease-in-out infinite',
        'cloud-drift': 'cloudDrift 8s ease-in-out infinite',
        'cloud-drift-slow': 'cloudDriftSlow 12s ease-in-out infinite',
        'cloud-float-reverse': 'cloudFloatRev 9s ease-in-out infinite',
      },
      keyframes: {
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        sway: {
          '0%, 100%': { transform: 'rotate(-4deg)', transformOrigin: 'top center' },
          '50%': { transform: 'rotate(4deg)', transformOrigin: 'top center' },
        },
        cloudDrift: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '50%': { transform: 'translate(10px, -6px) scale(1.02)' },
        },
        cloudDriftSlow: {
          '0%, 100%': { transform: 'translate(0px, 0px)' },
          '50%': { transform: 'translate(-8px, -10px)' },
        },
        cloudFloatRev: {
          '0%, 100%': { transform: 'translateY(0px) scale(1)' },
          '50%': { transform: 'translateY(8px) scale(0.98)' },
        }
      }
    },
  },
  plugins: [],
};

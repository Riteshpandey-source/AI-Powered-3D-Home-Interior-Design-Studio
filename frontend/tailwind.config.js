/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#FDFBF7",
          100: "#FAF3EA",
          200: "#F6E6CD",
          300: "#E5C378",
          400: "#DFB746",
          500: "#D4AF37", // Signature Gold
          600: "#800020", // Deep Cherry Burgundy
          700: "#6A001A",
          800: "#4D0210",
          900: "#290108",
          950: "#150004",
        },
        gold: {
          50: "#FFFDF9",
          100: "#FFF9E6",
          200: "#FCE2A1",
          300: "#F5D77C",
          400: "#E5C378",
          500: "#D4AF37",
          600: "#B8860B",
          700: "#9E7207",
          800: "#785806",
          900: "#523C04",
        },
        cherry: {
          50: "#FFF0F3",
          100: "#FFE0E6",
          200: "#F8B4C0",
          300: "#E86A82",
          400: "#D83452",
          500: "#C0142B",
          600: "#800020",
          700: "#660018",
          800: "#4D0210",
          900: "#240107",
        },
        surface: {
          light: "#FBF3E8",
          cardLight: "#FFFDF9",
          borderLight: "#E8DFD1",
          dark: "#140A0C",
          cardDark: "#1E090C",
          cardBorder: "#3D131B",
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        display: ['Georgia', 'Cambria', '"Playfair Display"', 'Times', 'serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s infinite linear',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        }
      }
    },
  },
  plugins: [],
}

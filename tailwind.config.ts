import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#00C48C',
          dark: '#00A37A',
          light: '#E6FBF5',
        },
        accent: {
          DEFAULT: '#FF6B6B',
          light: '#FFF0F0',
        },
        info: {
          DEFAULT: '#4D9EFF',
          light: '#EFF6FF',
        },
        surface: {
          bg: '#F5F7FA',
          card: '#FFFFFF',
          border: '#F0F0F0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '20px',
        '4xl': '24px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(0,0,0,0.06)',
        elevated: '0 8px 24px rgba(0,0,0,0.08)',
      },
    },
  },
  plugins: [],
};
export default config;

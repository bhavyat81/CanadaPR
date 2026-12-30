import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Official FIP / Canada.ca flag red is #EB2D37 (RGB 235, 45, 55).
        // red-600/700 are darkened shades so white text meets WCAG AA.
        red: {
          50: "#FDECEE",
          100: "#FBD5D8",
          200: "#F6AEB4",
          300: "#F07A82",
          400: "#EB4A53",
          500: "#EB2D37",
          600: "#D42630",
          700: "#B91C24",
          800: "#9B171E",
          900: "#7A1218",
          950: "#4A0B0F",
        },
      },
    },
  },
  plugins: [],
};
export default config;

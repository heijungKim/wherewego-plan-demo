import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ["var(--font-heading)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#fbf3ec",
          100: "#f5e3d3",
          200: "#e9c5a6",
          300: "#dda476",
          400: "#ce7f4e",
          500: "#bd5f32",
          600: "#a34b25",
          700: "#833a1d",
          800: "#5f2a16",
          900: "#3c1b0f",
        },
        cream: {
          50: "#fffdfb",
          100: "#fbf7f2",
          200: "#f3eae0",
        },
        ink: {
          50: "#f5f1ee",
          100: "#e8dfd8",
          200: "#c9b9ac",
          300: "#a28d7c",
          400: "#6e5647",
          500: "#4a362a",
          600: "#35261c",
          700: "#2a1c14",
          800: "#1f1410",
          900: "#140d0a",
        },
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        csi: {
          bg: "#06091F",          // Deep electric-navy dark background
          surface: "#0D1338",     // Elevated navy card/panel background
          surfaceLight: "#141D4D", // Hover / elevated navy surface
          border: "#1E275E",      // Crisp electric-navy borders
          sidebar: "#080D2B",     // Deep sapphire sidebar background
          purple: "#7C3AED",      // Primary purple accent
          purpleLight: "#A78BFA", // Light purple text
          green: "#22C55E",       // Active / Completed
          cyan: "#06B6D4",        // Confirmed / Info
          amber: "#F59E0B",       // Planned / Warning
          pink: "#EC4899",        // Accent / Creative
          text: "#E2E8F0",        // Primary text
          textMuted: "#94A3B8",   // Secondary text
          textDim: "#64748B",     // Dimmed text
        },
      },
    },
  },
  plugins: [],
};
export default config;

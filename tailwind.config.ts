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
          bg: "var(--background)",
          surface: "var(--surface)",
          raised: "var(--raised)",
          field: "var(--field)",
          dense: "var(--dense)",
          heading: "var(--dense-head)",
          border: "var(--line)",
          sidebar: "var(--midnight)",
          brand: "var(--royal)",
          shine: "var(--highlight)",
          ink: "var(--foreground)",
          muted: "var(--secondary)",
          link: "var(--link)",
          positive: "var(--positive)",
          danger: "var(--danger)",
          warning: "var(--warning)",
          accent: "var(--accent)",
          focus: "var(--focus)",
          veil: "var(--veil)",
          glass: "var(--blue-glass)",
          lime: "var(--lime)",
          mint: "var(--mint)",
        },
      },
    },
  },
  plugins: [],
};
export default config;

import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Superfícies e texto (dirigidos por CSS variables — tema claro/escuro)
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: "var(--card)",
        "card-foreground": "var(--card-foreground)",
        muted: "var(--muted)",
        "muted-foreground": "var(--muted-foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",

        // Azul corporativo profundo (identidade Litoral Plaza)
        brand: {
          50: "#eff5ff",
          100: "#dbe8fe",
          200: "#bfd7fe",
          300: "#93bbfd",
          400: "#6094fa",
          500: "#2563eb", // primária
          600: "#1d4fd7",
          700: "#1a3fb0",
          800: "#1b378f",
          900: "#0f2a4a", // azul profundo
          950: "#0a1c33",
        },

        // Cores semânticas (indicadores/alertas)
        success: "var(--success)",
        warning: "var(--warning)",
        danger: "var(--danger)",
        info: "var(--info)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        heading: ["var(--font-manrope)", "var(--font-inter)", "sans-serif"],
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.1rem",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 42 74 / 0.04), 0 1px 3px 0 rgb(15 42 74 / 0.06)",
        "card-hover": "0 4px 12px 0 rgb(15 42 74 / 0.10)",
      },
    },
  },
  plugins: [],
} satisfies Config;

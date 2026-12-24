/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm paper ground — the app reads like a printed register, not a dashboard.
        paper: {
          DEFAULT: "#f4f1e9",
          50: "#fbfaf6",
          100: "#f4f1e9",
          200: "#e7e1d3",
          300: "#d6cdb9",
        },
        // Deep pine-slate neutrals. Full scale so borders, muted text and headings
        // all come from one family instead of ad-hoc greys.
        ink: {
          50: "#f7f6f1",
          100: "#eceadf",
          200: "#dad6c6",
          300: "#c0bbaa",
          400: "#918d7f",
          500: "#6a6a5f",
          600: "#4e5148",
          700: "#3a3f39",
          800: "#262b27",
          900: "#171d1a",
          950: "#0c1210",
        },
        // Primary: institutional green. Used for actions, active nav, emphasis.
        brand: {
          50: "#eef6f2",
          100: "#d4e9e0",
          200: "#acd4c4",
          300: "#7cb9a4",
          400: "#4b9a83",
          500: "#2c7f6a",
          600: "#1d6656",
          700: "#165246",
          800: "#123f37",
          900: "#0e3129",
          950: "#081e19",
        },
        // Secondary accent: the stamp / highlight colour on a paper form.
        sand: {
          50: "#fdf7e8",
          100: "#faeccf",
          200: "#f3d79c",
          300: "#e9bd68",
          400: "#dda544",
          500: "#c98a2e",
          600: "#a96c22",
          700: "#85511d",
        },
        // Tertiary accent: terracotta, for risk and destructive states.
        clay: {
          50: "#fbf0ec",
          100: "#f6ddd4",
          200: "#ecbcab",
          300: "#dd967c",
          400: "#c9714f",
          500: "#b4553c",
          600: "#95412d",
          700: "#773424",
        },
      },
      fontFamily: {
        sans: ["Public Sans", "system-ui", "Segoe UI", "sans-serif"],
        display: ["Fraunces", "Georgia", "Times New Roman", "serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,29,26,0.05), 0 8px 24px -18px rgba(23,29,26,0.35)",
        raise: "0 2px 4px rgba(23,29,26,0.06), 0 18px 40px -24px rgba(23,29,26,0.45)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.6)",
      },
      borderRadius: {
        card: "0.875rem",
      },
      letterSpacing: {
        label: "0.14em",
      },
      backgroundImage: {
        "paper-grid":
          "linear-gradient(to right, rgba(23,29,26,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(23,29,26,0.045) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "28px 28px",
      },
    },
  },
  plugins: [],
};

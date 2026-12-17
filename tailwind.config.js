/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sidebar: {
          DEFAULT: "#12182B",
          text: "#C7C9D6",
          active: "#F5A623",
          "active-text": "#412402",
          // One step lighter than the sidebar background — replaces `bg-white/5`.
          hover: "#1E2436",
          // Divider inside the sidebar — replaces `border-white/10`.
          border: "#292F40",
        },
        background: "rgb(var(--page-bg) / <alpha-value>)",
        // The single primary action colour: brand blue (#2563EB), both themes.
        primary: {
          DEFAULT: "rgb(var(--primary) / <alpha-value>)",
          fg: "rgb(var(--on-primary) / <alpha-value>)",
        },
        surface: {
          DEFAULT: "rgb(var(--surface) / <alpha-value>)",
          raised: "rgb(var(--surface-raised) / <alpha-value>)",
          sunken: "rgb(var(--surface-sunken) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--line) / <alpha-value>)",
          strong: "rgb(var(--line-strong) / <alpha-value>)",
        },
        fg: {
          DEFAULT: "rgb(var(--fg) / <alpha-value>)",
          secondary: "rgb(var(--fg-secondary) / <alpha-value>)",
          muted: "rgb(var(--fg-muted) / <alpha-value>)",
          faint: "rgb(var(--fg-faint) / <alpha-value>)",
        },
        purple: { DEFAULT: "#6D28D9", light: "#A78BFA", dark: "#4C1D95" },
        // Brand blue (yangi dizayn, 2026-12-18). Theme-aware via index.css:
        // `dark` is the readable text shade (deep blue in light, pale in dark).
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          light: "rgb(var(--accent-light) / <alpha-value>)",
          dark: "rgb(var(--accent-dark) / <alpha-value>)",
          fg: "rgb(var(--accent-fg) / <alpha-value>)",
        },
        // Fixed dark-navy plaque (#12182B) for hero cards — both themes.
        ink: "rgb(var(--ink) / <alpha-value>)",
        // Soft per-meaning tints for colourful stat cards (both themes).
        tint: {
          "green-bg": "rgb(var(--tint-green-bg) / <alpha-value>)",
          "green-fg": "rgb(var(--tint-green-fg) / <alpha-value>)",
          "orange-bg": "rgb(var(--tint-orange-bg) / <alpha-value>)",
          "orange-fg": "rgb(var(--tint-orange-fg) / <alpha-value>)",
          "rose-bg": "rgb(var(--tint-rose-bg) / <alpha-value>)",
          "rose-fg": "rgb(var(--tint-rose-fg) / <alpha-value>)",
          "blue-bg": "rgb(var(--tint-blue-bg) / <alpha-value>)",
          "blue-fg": "rgb(var(--tint-blue-fg) / <alpha-value>)",
          "purple-bg": "rgb(var(--tint-purple-bg) / <alpha-value>)",
          "purple-fg": "rgb(var(--tint-purple-fg) / <alpha-value>)",
          "teal-bg": "rgb(var(--tint-teal-bg) / <alpha-value>)",
          "teal-fg": "rgb(var(--tint-teal-fg) / <alpha-value>)",
        },
        // Feruza (turquoise) — the Samarkand-tile secondary. Sits beside the
        // gold accent the way glazed tile sits against gilt on a madrasa
        // portal. Same both themes, like accent. `bg` is the tinted chip fill.
        secondary: {
          DEFAULT: "#12897F",
          light: "#3AC7BB",
          dark: "#0B5F58",
          bg: "#D6EFEC",
        },
        // Terrakota (fired-clay warmth) — third motif colour, used sparingly.
        clay: {
          DEFAULT: "#B85B30",
          light: "#D98552",
          dark: "#8A3F1F",
          bg: "#F7E6DC",
        },
        // Kechikdi / "late" — the amber-warning semantic, distinct from the
        // gold accent so a status never reads as a primary action.
        warning: {
          DEFAULT: "#B87A12",
          bg: "#FBF0D5",
        },
        success: {
          DEFAULT: "#0F6E56",
          bg: "#E1F5EE",
        },
        danger: {
          DEFAULT: "#A32D2D",
          bg: "#FCEBEB",
        },
        // Semantic informational hue (categories, neutral highlights). Values
        // match scheduleBlock.blue so nothing changes visually, but components
        // no longer borrow a calendar-block token for a semantic purpose.
        info: {
          DEFAULT: "#1D4ED8",
          bg: "#DBEAFE",
        },
        scheduleBlock: {
          teal: { bg: "#CCFBF1", text: "#0F766E", border: "#5EEAD4" },
          blue: { bg: "#DBEAFE", text: "#1D4ED8", border: "#93C5FD" },
          violet: { bg: "#EDE9FE", text: "#6D28D9", border: "#C4B5FD" },
          rose: { bg: "#FFE4E6", text: "#BE123C", border: "#FDA4AF" },
          amber: { bg: "#FEF3C7", text: "#92400E", border: "#FCD34D" },
          green: { bg: "#DCFCE7", text: "#15803D", border: "#86EFAC" },
          pink: { bg: "#FCE7F3", text: "#BE185D", border: "#F9A8D4" },
        },
      },
      borderRadius: {
        // Yangi dizayn: big soft cards, rounded buttons (as the CRM web app).
        card: "22px",
        btn: "14px",
      },
      backgroundImage: {
        "gradient-blue": "linear-gradient(#0A84FF, #0A84FF)",
        "gradient-green": "linear-gradient(#248A3D, #248A3D)",
        "gradient-orange": "linear-gradient(#C27C0E, #C27C0E)",
        "gradient-purple": "linear-gradient(#5E5CE6, #5E5CE6)",
        "gradient-rose": "linear-gradient(#D70015, #D70015)",
        "gradient-teal": "linear-gradient(#0F766E, #0F766E)",
        // Brand gradients for the redesign: warm gilt and glazed feruza. Used
        // on the primary action, the salary hero, and stat cards.
        "gradient-gold": "linear-gradient(#E8A33A, #E8A33A)",
        // Deep glazed feruza — dark enough that white text stays legible
        // across the whole sweep (the bright mint it started as failed WCAG on
        // its light end), and closer to real Samarkand tile besides.
        "gradient-feruza": "linear-gradient(#0F766E, #0F766E)",
        "gradient-clay": "linear-gradient(#B85B30, #B85B30)",
        // Dark-mode stat gradients, brightened one step for a more vivid,
        // premium read while white text stays AA on the lighter (top-left)
        // stop.
        "gradient-blue-dark": "linear-gradient(#0A84FF, #0A84FF)",
        "gradient-green-dark": "linear-gradient(#30D158, #30D158)",
        "gradient-orange-dark": "linear-gradient(#C27C0E, #C27C0E)",
        "gradient-purple-dark": "linear-gradient(#5E5CE6, #5E5CE6)",
        "gradient-rose-dark": "linear-gradient(#FF453A, #FF453A)",
        "gradient-teal-dark": "linear-gradient(#0F766E, #0F766E)",
        // Girih tile: two overlapping squares (one rotated 45°) forming an
        // eight-pointed star outline. This is the ONLY place a raw hex is
        // allowed in the design system (accent #F5A623 at 6% opacity).
        "girih-sidebar":
          "url(\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='40'%20height='40'%20viewBox='0%200%2040%2040'%3E%3Cg%20fill='none'%20stroke='%23F5A623'%20stroke-width='1'%20opacity='0.06'%3E%3Crect%20x='8'%20y='8'%20width='24'%20height='24'/%3E%3Crect%20x='8'%20y='8'%20width='24'%20height='24'%20transform='rotate(45%2020%2020)'/%3E%3C/g%3E%3C/svg%3E\")",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        // Page titles and big figures (Outfit 600–700), as in the CRM web app.
        display: ["Outfit", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        // Card depth + a top light edge, both theme-aware via CSS variables
        // (defined in index.css). Every `shadow-card` element gains soft
        // elevation in light and a lifted, glossy edge in dark.
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        // Soft gilt glow under an active gold element (bottom-tab pill, FAB).
        "glow-accent": "0 8px 22px -8px rgba(242, 169, 60, 0.6)",
        // Coloured glows for active status chips — a lit, tappable feel.
        "glow-success": "0 8px 18px -8px rgba(16, 185, 129, 0.6)",
        "glow-warning": "0 8px 18px -8px rgba(245, 166, 35, 0.55)",
        "glow-danger": "0 8px 18px -8px rgba(220, 80, 80, 0.55)",
        // Floating bottom dock and its raised centre button (active = ringed).
        dock: "var(--shadow-dock)",
        // Raised centre button of the dock: a soft blue glow.
        "dock-center": "0 10px 22px -8px rgba(37, 99, 235, 0.65)",
      },
    },
  },
  plugins: [],
};

import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta Zenith Excellence
        brand: {
          primario:   "#D4FF00", // Soft Neon Lime
          secundario: "#FF3D00", // Vivid Vermillion
          terciario:  "#00F5FF", // Electric Cyan
          cuaternario: "#7B61FF", // Royal Purple
        },
        // Superficies de alta fidelidad
        superficie: {
          base:    "#030303",
          elevado: "#0A0A0A",
          overlay: "#111111",
          sutil:   "#181818",
          cristal: "rgba(255, 255, 255, 0.03)",
        },
        // Estados semánticos refinados
        exito:       "#00E676",
        advertencia: "#FFAB00",
        peligro:     "#FF1744",
        informacion: "#2979FF",

        // shadcn/ui compatibilidad
        background:  "hsl(var(--background))",
        foreground:  "hsl(var(--foreground))",
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT:    "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT:    "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input:  "hsl(var(--input))",
        ring:   "hsl(var(--ring))",
      },
      fontFamily: {
        display: ["'Outfit'", "sans-serif"],
        sans:    ["'Inter'", "sans-serif"],
        mono:    ["'JetBrains Mono'", "monospace"],
      },
      fontSize: {
        "metrica-xl": ["clamp(2.5rem, 6vw, 5rem)", { lineHeight: "0.9", letterSpacing: "-0.04em" }],
        "metrica-lg": ["clamp(1.8rem, 4vw, 3.5rem)", { lineHeight: "1", letterSpacing: "-0.03em" }],
        "titulo-xl":  ["clamp(1.75rem, 3.5vw, 2.75rem)", { lineHeight: "1.1" }],
      },
      borderRadius: {
        lg:   "var(--radius)",
        md:   "calc(var(--radius) - 2px)",
        sm:   "calc(var(--radius) - 4px)",
        xl:   "calc(var(--radius) + 8px)",
        "2xl": "calc(var(--radius) + 16px)",
        "3xl": "32px",
      },
      boxShadow: {
        "tarjeta":  "0 8px 32px rgba(0, 0, 0, 0.8)",
        "acento":   "0 0 30px rgba(212, 255, 0, 0.1)",
        "acento-md": "0 8px 40px rgba(212, 255, 0, 0.15)",
        "premium":  "0 20px 50px rgba(0, 0, 0, 0.5)",
        "glass":    "inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
      },
      backgroundImage: {
        "mesh-gradient": "radial-gradient(at 0% 0%, rgba(212, 255, 0, 0.05) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(0, 245, 255, 0.05) 0px, transparent 50%)",
        "gradient-zenith":   "linear-gradient(135deg, #D4FF00, #A2C200)",
        "gradient-vivid":    "linear-gradient(135deg, #FF3D00, #D13200)",
        "gradient-cyan":     "linear-gradient(135deg, #00F5FF, #00B4BD)",
        "gradient-surface":  "linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0) 100%)",
      },
      animation: {
        "shimmer":          "shimmer 2s linear infinite",
        "pulso-glow":       "pulso-glow 3s ease-in-out infinite",
        "float":            "float 6s ease-in-out infinite",
        "reveal-up":        "reveal-up 0.6s cubic-bezier(0.23, 1, 0.32, 1) both",
        "reveal-right":     "reveal-right 0.6s cubic-bezier(0.23, 1, 0.32, 1) both",
        "accordion-down":   "accordion-down 0.2s ease-out",
        "accordion-up":     "accordion-up 0.2s ease-out",
      },
      keyframes: {
        shimmer: {
          "0%":   { "background-position": "-200% 0" },
          "100%": { "background-position": "200% 0" },
        },
        "pulso-glow": {
          "0%, 100%": { opacity: "1", filter: "brightness(1)" },
          "50%":      { opacity: "0.8", filter: "brightness(1.2)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%":      { transform: "translateY(-15px)" },
        },
        "reveal-up": {
          from: { opacity: "0", transform: "translateY(30px) scale(0.98)" },
          to:   { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "reveal-right": {
          from: { opacity: "0", transform: "translateX(30px)" },
          to:   { opacity: "1", transform: "translateX(0)" },
        },
        "accordion-down": {
          from: { height: "0" },
          to:   { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to:   { height: "0" },
        },
      },
      screens: {
        xs: "480px",
      },
    },
  },
  plugins: [
    (await import("tailwindcss-animate")).default,
  ],
};

export default config;

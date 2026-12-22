/** @type {import('tailwindcss').Config} */
export default {
  // El plano de priusApp (src/components/plano) trae variantes `dark:` que solo
  // tienen que prenderse en el CRM. Con 'class' (y sin poner nunca la clase)
  // no se activan por el tema del sistema del visitante. Ver PORTABILIDAD.md.
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        '2xl': '1440px',
        '3xl': '1800px',
      },
      // Sistema visual "Bolt" (rebranding 12/2026). Los mismos valores viven
      // como variables CSS en :root (src/index.css). Ver CLAUDE.md → Sistema
      // de diseño. Las claves de texto se llaman igual que el token, así la
      // clase queda `text-strong`, `text-muted`, `text-on-dark`, etc.
      colors: {
        // Base oscura
        ink: {
          950: '#0B1116',
          900: '#101A22',
          850: '#1D2A34',
          700: '#34414A',
        },
        'hero-account': '#101011',
        // Textos
        strong: '#172029',
        heading: '#18242D',
        body: '#40505A',
        muted: '#79838A',
        faint: '#8C969A',
        'on-dark': '#C8D0D5',
        'on-dark-muted': '#9FB0BA',
        // Superficies claras
        surface: '#FFFFFF',
        canvas: '#F6F6F4',
        chip: '#EBECE9',
        line: '#E7E9E5',
        'line-soft': '#EDF0ED',
        // Dorado: único acento de la landing. `gold` (DEFAULT) es alias de
        // gold-500 para no reescribir cada bg-gold / text-gold existente.
        gold: {
          DEFAULT: '#F7C943',
          500: '#F7C943',
          400: '#FFD75D',
          text: '#F4C83F',
          ink: '#94741C',
          soft: '#FFF5D7',
          'soft-ink': '#886A14',
          nav: '#F9CB45',
          // Texto dorado sobre fondo claro (canvas/blanco), solo landing:
          // #A87C14 da 3,49:1 sobre canvas; gold-text daba 1,45:1.
          'on-light': '#A87C14',
        },
        'gold-hover': '#FFD75D',
        star: '#F0B429',
        // Secundario: solo Mi cuenta (la landing no usa teal).
        teal: {
          900: '#153D4A',
          200: '#B1C3C6',
          soft: '#DCEEF1',
          icon: '#286A7C',
        },
        // Mercado Playa (12/2026): solo en su sección de la landing y en su
        // tarjeta de Mi Prius. Celeste del logo, bordó de la "M".
        mercado: {
          celeste: '#A9D8EA',
          bordo: '#620B1E',
          'bordo-700': '#4A0816',
          crema: '#F7F4EE',
        },
        // Alias heredados, apuntando a los tokens nuevos.
        hairline: '#E7E9E5',
        prius: {
          white: '#FFFFFF',
          black: '#000000',
          background: '#F6F6F4',
        }
      },
      fontFamily: {
        sans: ['"DM Sans"', 'sans-serif'],
        display: ['"Space Grotesk"', 'sans-serif'],
        // Antetítulos y etiquetas de Mercado Playa (tipo máquina de escribir).
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        lg: '8px',
        md: '4px',
        sm: '2px',
      },
      spacing: {
        'margin-desktop': '64px',
        'margin-mobile': '20px',
        'gutter': '24px',
      },
    },
  },
  plugins: [],
}
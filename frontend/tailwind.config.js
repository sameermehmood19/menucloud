// Design tokens taken from the Figma "MenuCloud Luxury / Design system" frame.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        espresso: '#141210', // dark surfaces
        charcoal: '#23201C', // dark cards / body text
        ivory: '#FAF7F2', // canvas
        linen: '#F1EBE1', // alternate surfaces
        gold: '#C9A96E', // accents on dark
        brass: '#9C7B45', // accents on light
        forest: '#1F3A2E', // primary actions
        taupe: '#8A8178', // muted text
        hairline: '#E4DCCE', // borders
        sage: '#5F8A62', // success
        wine: '#9B2C2C', // errors
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        script: ['"Great Vibes"', 'cursive'],
        mono: ['"Roboto Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        eyebrow: ['11px', { lineHeight: '16px', letterSpacing: '4px' }],
        caption: ['10px', { lineHeight: '14px', letterSpacing: '1.7px' }],
        small: ['13px', { lineHeight: '19px' }],
        control: ['14px', { lineHeight: '20px' }],
        body: ['15px', { lineHeight: '23px' }],
        h3: ['30px', { lineHeight: '34px' }],
        h2: ['46px', { lineHeight: '46px', letterSpacing: '-0.184px' }],
        display: ['76px', { lineHeight: '75px', letterSpacing: '-0.76px' }],
      },
      borderRadius: { card: '10px', pill: '21px' },
      boxShadow: {
        warm: '0 14px 38px rgba(20,18,16,0.18)',
        card: '0 14px 19px rgba(20,18,16,0.18)',
      },
      keyframes: {
        slideIn: { from: { opacity: 0, transform: 'translateY(-8px)' }, to: { opacity: 1, transform: 'none' } },
        loadbar: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(190%)' } },
      },
      animation: { slideIn: 'slideIn .3s ease-out', loadbar: 'loadbar 1.4s ease-in-out infinite' },
    },
  },
  plugins: [],
};

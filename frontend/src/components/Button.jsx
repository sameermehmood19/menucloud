import arrowIvory from '../assets/icons/arrow-right-ivory.svg';

const variants = {
  forest: 'bg-forest text-ivory hover:bg-[#2a4d3d]',
  gold: 'bg-gold text-espresso hover:bg-[#d4b67d]',
  outline: 'border border-hairline bg-ivory text-forest hover:bg-linen',
  link: 'text-forest hover:underline',
};

// Pill button from the design system. `arrow` adds the trailing arrow icon.
export default function Button({ variant = 'forest', arrow = false, large = false, className = '', children, ...props }) {
  // Buttons given a fixed width (w-...) keep their label centred without extra side padding.
  const pad = /(^|\s)w-/.test(className) ? '' : 'px-6';
  const shape = variant === 'link' ? '' : `${large ? 'h-[49px] rounded-[25px]' : 'h-[42px] rounded-pill'} ${pad}`;
  return (
    <button
      className={`inline-flex items-center justify-center gap-[9px] whitespace-nowrap text-control font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${shape} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
      {arrow && <img src={arrowIvory} alt="" className="h-4 w-4" />}
    </button>
  );
}

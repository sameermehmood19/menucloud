// Switch from the design system. tone: forest (tables) or sage (banner/modal).
export default function Toggle({ checked, onChange, tone = 'forest', label, disabled, ...props }) {
  const on = tone === 'sage' ? 'bg-sage' : 'bg-forest';
  return (
    <span className="inline-flex h-[29px] items-center gap-[7px]">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`flex h-[23px] w-[41px] items-center rounded-xl px-[3px] transition-colors disabled:opacity-50 ${checked ? `${on} justify-end` : 'justify-start bg-taupe'}`}
        {...props}
      >
        <span className="h-[17px] w-[17px] rounded-[9px] bg-ivory" />
      </button>
      {label && <span className="text-small text-forest">{label}</span>}
    </span>
  );
}

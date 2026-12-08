// Text input from the design system: caption label, hairline field, gold focus, wine error.
export default function Input({ label, error, right, className = '', id, ...props }) {
  const border = error ? 'border-wine' : 'border-hairline focus-within:border-gold';
  return (
    <div className={`flex flex-col gap-[5px] ${className}`}>
      {label && (
        <label htmlFor={id} className="caption text-charcoal">
          {label}
        </label>
      )}
      <div className={`flex h-[42px] items-center justify-between rounded-card border bg-ivory px-3 ${border}`}>
        <input
          id={id}
          className="h-full w-full bg-transparent text-control font-medium text-charcoal outline-none placeholder:text-taupe"
          {...props}
        />
        {right}
      </div>
      {error && <p className="text-small text-wine">{error}</p>}
    </div>
  );
}

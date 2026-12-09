import plateIcon from '../assets/icons/plate.svg';

// Centered "nothing here" panel used inside tables and grids.
export default function EmptyState({ title, text, children, className = 'h-[320px]' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-4 text-center ${className}`}>
      <span className="flex h-[66px] w-[66px] items-center justify-center rounded-card border border-hairline bg-linen">
        <img src={plateIcon} alt="" className="h-10 w-10" />
      </span>
      <h2 className="mt-[12px] text-[40px] leading-[44px]">{title}</h2>
      <p className="mt-3 max-w-[401px] text-body text-charcoal">{text}</p>
      {children}
    </div>
  );
}

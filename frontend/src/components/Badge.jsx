const dots = { active: 'bg-sage', inactive: 'bg-taupe', replaced: 'bg-taupe', live: 'bg-sage' };
const labels = { active: 'Active', inactive: 'Inactive', replaced: 'Replaced', live: 'Live' };

// Status pill: Active / Inactive / Replaced / Live.
export default function Badge({ status = 'active', children }) {
  const live = status === 'live';
  return (
    <span
      className={`inline-flex items-center bg-ivory text-small ${
        live ? 'h-[23px] gap-1.5 rounded-xl px-2 text-forest' : 'h-[27px] gap-[7px] rounded-[14px] border border-hairline px-[9px] text-espresso'
      }`}
    >
      <span className={`h-[7px] w-[7px] rounded ${dots[status]}`} />
      {children || labels[status]}
    </span>
  );
}

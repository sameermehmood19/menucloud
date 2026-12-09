// Eyebrow + big serif heading used at the top of each page section.
export default function PageHead({ eyebrow, title, children }) {
  return (
    <div className="flex min-h-[58px] flex-wrap items-center justify-between gap-3">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="text-[41px] leading-[40px] tracking-[-0.164px]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

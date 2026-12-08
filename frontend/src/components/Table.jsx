// Table from the design system. columns: [{ key, label, width, render(row) }]
// Column widths are proportional (fr) so the table scales with the page.
export default function Table({ columns, rows, rowKey = 'id', empty, footer, rowClass = () => '' }) {
  const grid = { gridTemplateColumns: columns.map((c) => `minmax(0,${c.width}fr)`).join(' ') };
  return (
    <div className="overflow-hidden rounded-card border border-hairline bg-ivory">
      <div className="grid h-[42px] items-center bg-linen px-[14px]" style={grid}>
        {columns.map((c) => (
          <div key={c.key} className="caption text-charcoal" style={{ letterSpacing: '1px' }}>
            {c.label}
          </div>
        ))}
      </div>
      {rows.length === 0
        ? empty
        : rows.map((row) => (
            <div key={row[rowKey]} className={`grid h-[60px] items-center border-b border-hairline px-[14px] ${rowClass(row)}`} style={grid}>
              {columns.map((c) => (
                <div key={c.key} className="min-w-0">
                  {c.render(row)}
                </div>
              ))}
            </div>
          ))}
      {footer && <div className="flex h-[44px] items-center justify-between px-[14px]">{footer}</div>}
    </div>
  );
}

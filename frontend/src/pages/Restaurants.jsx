import { useMemo, useState } from 'react';
import useRestaurants from '../lib/useRestaurants';
import AddRestaurantModal from '../components/AddRestaurantModal';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import PageHead from '../components/PageHead';
import RestaurantTable from '../components/RestaurantTable';
import useQuery from '../lib/useQuery';
import Topbar from '../components/Topbar';

const PAGE_SIZE = 8;
const FILTERS = [['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive']];

// /restaurants: every restaurant, with search, an active/inactive filter and an add button.
export default function Restaurants() {
  const { restaurants, setRestaurants, error, reload } = useRestaurants();
  const term = useQuery();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const list = restaurants || [];

  const filtered = useMemo(
    () => list.filter((r) =>
      (filter === 'all' || (filter === 'active') === r.is_active) &&
      (!term || r.name.toLowerCase().includes(term) || r.code.toLowerCase().includes(term))),
    [list, filter, term]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const count = (key) => list.filter((r) => key === 'all' || (key === 'active') === r.is_active).length;

  const empty = (
    <EmptyState
      className="h-[320px] border-b border-hairline"
      title={list.length === 0 ? 'No restaurants yet' : 'No matching restaurants'}
      text={list.length === 0 ? 'Add a restaurant to start publishing menus to its displays.' : 'Try a different name, ID or filter.'}
    >
      {list.length === 0 && <Button arrow className="mt-8 w-[232px]" onClick={() => setAdding(true)}>Add Your First Restaurant</Button>}
    </EmptyState>
  );

  return (
    <>
      <Topbar title="Restaurants">
        <Button arrow className="w-[178px]" onClick={() => setAdding(true)}>+ Add Restaurant</Button>
      </Topbar>
      <div className="flex flex-col gap-4 px-8 pb-8 pt-6">
        <PageHead eyebrow="MANAGE" title="All Restaurants" />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="flex gap-2" role="group" aria-label="Filter by subscription">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => { setFilter(key); setPage(0); }}
                aria-pressed={filter === key}
                className={`h-[34px] rounded-pill border px-4 text-small font-medium ${filter === key ? 'border-forest bg-forest text-ivory' : 'border-hairline bg-ivory text-forest hover:bg-linen'}`}
              >
                {label} · {count(key)}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">Could not load restaurants: {error}</p>}
        {!restaurants && !error ? (
          <p className="rounded-card border border-hairline bg-ivory p-8 text-small text-taupe">Loading restaurants…</p>
        ) : (
          <RestaurantTable
            rows={visible}
            setRows={setRestaurants}
            reload={reload}
            empty={empty}
            footer={
              <>
                <span className="text-small text-charcoal">
                  {filtered.length === 0 ? '0 restaurants' : `Showing ${current * PAGE_SIZE + 1}–${Math.min(filtered.length, (current + 1) * PAGE_SIZE)} of ${filtered.length}`}
                </span>
                {pages > 1 && (
                  <span className="flex items-center gap-2">
                    <button disabled={current === 0} onClick={() => setPage(current - 1)} className="caption text-brass disabled:opacity-30" aria-label="Previous page">‹</button>
                    <span className="caption text-brass">PAGE {String(current + 1).padStart(2, '0')} / {String(pages).padStart(2, '0')}</span>
                    <button disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="caption text-brass disabled:opacity-30" aria-label="Next page">›</button>
                  </span>
                )}
              </>
            }
          />
        )}
      </div>
      <AddRestaurantModal open={adding} onClose={() => setAdding(false)} restaurants={list} onCreated={() => { setPage(0); reload(); }} />
    </>
  );
}

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import useRestaurants from '../lib/useRestaurants';
import { formatDateTime } from '../lib/format';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import PageHead from '../components/PageHead';
import useQuery from '../lib/useQuery';
import Topbar from '../components/Topbar';

// /menus: one card per restaurant showing its current active menu. Click opens the restaurant.
export default function Menus() {
  const { restaurants, error } = useRestaurants();
  const term = useQuery();
  const list = useMemo(
    () => (restaurants || []).filter((r) => !term || r.name.toLowerCase().includes(term) || r.code.toLowerCase().includes(term)),
    [restaurants, term]
  );

  return (
    <>
      <Topbar title="Menus" />
      <div className="flex flex-col gap-4 px-8 pb-8 pt-6">
        <PageHead eyebrow="LIBRARY" title="Current Menus" />
        {error && <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">Could not load menus: {error}</p>}
        {!restaurants && !error && <p className="rounded-card border border-hairline bg-ivory p-8 text-small text-taupe">Loading menus…</p>}
        {restaurants && list.length === 0 && (
          <div className="rounded-card border border-hairline bg-ivory">
            <EmptyState
              title={restaurants.length === 0 ? 'No menus yet' : 'No matching menus'}
              text={restaurants.length === 0 ? 'Add a restaurant first, then upload its menu.' : 'Try a different name or ID.'}
            />
          </div>
        )}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {list.map((r) => (
            <Link
              key={r.id}
              to={`/restaurants/${r.id}`}
              className="group flex flex-col gap-3 rounded-card border border-hairline bg-linen p-3 transition-shadow hover:shadow-card"
            >
              <div className="flex h-[240px] items-center justify-center overflow-hidden rounded-card border border-hairline bg-ivory p-2">
                {r.menu_image_url ? (
                  <img src={r.menu_image_url} alt={`${r.name} menu`} className={`max-h-full max-w-full rounded-[3px] object-contain ${r.is_active ? '' : 'opacity-60'}`} />
                ) : (
                  <p className="px-4 text-center text-small text-taupe">No menu uploaded yet</p>
                )}
              </div>
              <div className="flex items-start justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-control font-medium text-espresso group-hover:underline">{r.name}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-brass">{r.code}</p>
                </div>
                <Badge status={r.is_active ? 'active' : 'inactive'} />
              </div>
              <p className="px-1 text-small text-charcoal">{r.menu_updated_at ? `Updated ${formatDateTime(r.menu_updated_at)}` : 'Nothing published yet'}</p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

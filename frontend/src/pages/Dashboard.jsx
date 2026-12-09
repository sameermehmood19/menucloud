import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useRestaurants from '../lib/useRestaurants';
import { isToday, greeting, timeAgo } from '../lib/format';
import AddRestaurantModal from '../components/AddRestaurantModal';
import Button from '../components/Button';
import Card from '../components/Card';
import RestaurantTable from '../components/RestaurantTable';
import Topbar from '../components/Topbar';
import heroImg from '../assets/img/dashboard-hero.png';
import arrowGreen from '../assets/icons/arrow-green.svg';
import activityIcon from '../assets/icons/activity-heading.svg';
import plateIcon from '../assets/icons/plate.svg';

const PAGE_SIZE = 6;

export default function Dashboard() {
  const [params] = useSearchParams();
  const { restaurants, setRestaurants, error, reload: load } = useRestaurants();
  const [adding, setAdding] = useState(false);
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const q = (params.get('q') || '').trim().toLowerCase();

  const list = restaurants || [];
  const stats = {
    total: list.length,
    active: list.filter((r) => r.is_active).length,
    inactive: list.filter((r) => !r.is_active).length,
    today: list.filter((r) => isToday(r.menu_updated_at)).length,
  };

  const filtered = useMemo(
    () => list.filter((r) => !q || r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)),
    [list, q]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = showAll ? filtered : filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const first = filtered.length ? (showAll ? 1 : current * PAGE_SIZE + 1) : 0;
  const last = showAll ? filtered.length : Math.min(filtered.length, (current + 1) * PAGE_SIZE);

  // Recent activity is built from real data: menu uploads and new restaurants.
  const activity = useMemo(() => {
    const events = [];
    list.forEach((r) => {
      if (r.menu_updated_at) events.push({ title: 'Menu published', code: r.code, at: r.menu_updated_at });
      events.push({ title: 'Restaurant added', code: r.code, at: r.created_at });
    });
    return events.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 4);
  }, [list]);

  const emptyState = (
    <div className="flex h-[360px] flex-col items-center justify-center border-b border-hairline px-4 text-center">
      <span className="flex h-[66px] w-[66px] items-center justify-center rounded-card border border-hairline bg-linen">
        <img src={plateIcon} alt="" className="h-10 w-10" />
      </span>
      <h2 className="mt-[12px] text-[40px] leading-[44px]">{q ? 'No matching restaurants' : 'No restaurants yet'}</h2>
      <p className="mt-3 max-w-[401px] text-body text-charcoal">
        {q ? 'Try a different name or ID.' : 'Add a restaurant to start publishing menus to its displays.'}
      </p>
      {!q && (
        <Button arrow className="mt-8 w-[232px]" onClick={() => setAdding(true)}>
          Add Your First Restaurant
        </Button>
      )}
    </div>
  );

  return (
    <>
      <Topbar title="Dashboard">
        <Button arrow className="w-[178px]" onClick={() => setAdding(true)}>
          + Add Restaurant
        </Button>
      </Topbar>

      <div className="flex flex-col gap-[22px] px-8 pb-8 pt-6">
        {/* Hero with real numbers */}
        <section className="relative h-[220px] overflow-hidden rounded-card bg-espresso">
          <img src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div
            className="absolute inset-0"
            style={{ backgroundImage: 'linear-gradient(90deg, rgba(20,18,16,0.98) 0%, rgba(20,18,16,0.87) 24%, rgba(20,18,16,0.61) 55%, rgba(20,18,16,0.18) 80%, rgba(20,18,16,0.06) 100%)' }}
          />
          <div className="absolute left-[30px] top-[23px]">
            <p className="text-eyebrow font-medium text-gold">{greeting()}, ADMIN</p>
            <h2 className="pt-[7px] text-[47px] leading-[43px] tracking-[-0.188px] text-ivory">
              Your Restaurants,
              <br />
              <em className="text-gold">At a Glance.</em>
            </h2>
          </div>
          <div className="absolute left-[30px] top-[137px] h-px w-[648px] max-w-[calc(100%-60px)] bg-gold opacity-[0.48]" />
          <div className="absolute left-[30px] top-[148px] flex h-[61px] items-center gap-[17px]">
            {[
              ['Restaurants', stats.total],
              ['Active', stats.active],
              ['Inactive', stats.inactive],
              ['Menus Updated Today', stats.today],
            ].map(([label, value], i) => (
              <div key={label} className="flex items-center gap-[17px]">
                {i > 0 && <span className="h-[37px] w-px bg-gold opacity-[0.53]" />}
                <div className="flex flex-col gap-px">
                  <span className="font-serif text-[38px] font-semibold leading-[38px] text-ivory">{value}</span>
                  <span className="whitespace-nowrap text-[12px] leading-[17px] text-linen">{label}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-[22px] xl:grid-cols-[minmax(0,1fr)_244px]" id="restaurants">
          {/* Restaurant registry */}
          <section className="flex flex-col gap-3">
            <div className="flex h-[58px] items-center justify-between">
              <div>
                <p className="eyebrow">MANAGE</p>
                <h2 className="text-[41px] leading-[40px] tracking-[-0.164px]">All Restaurants</h2>
              </div>
              {filtered.length > PAGE_SIZE && (
                <button onClick={() => setShowAll((s) => !s)} className="flex items-center gap-[7px] text-control font-medium text-forest">
                  {showAll ? 'Show Less' : 'View All'}
                  <img src={arrowGreen} alt="" className="h-4 w-4" />
                </button>
              )}
            </div>

            {error && <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">Could not load restaurants: {error}</p>}
            {!restaurants && !error ? (
              <p className="rounded-card border border-hairline bg-ivory p-8 text-small text-taupe">Loading restaurants…</p>
            ) : (
              <RestaurantTable
                rows={visible}
                setRows={setRestaurants}
                reload={load}
                empty={emptyState}
                footer={
                  <>
                    <span className="text-small text-charcoal">
                      {filtered.length === 0
                        ? '0 restaurants'
                        : `Showing ${first}–${last} of ${filtered.length} restaurant${filtered.length === 1 ? '' : 's'}`}
                    </span>
                    {!showAll && pages > 1 && (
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
          </section>

          {/* Recent activity */}
          <Card className="flex flex-col gap-[14px] p-[17px]">
            <div className="flex flex-col gap-1">
              <p className="eyebrow">WORKSPACE LOG</p>
              <div className="flex items-center justify-between">
                <Link to="/activity" className="text-h3 hover:underline" title="See all activity">Recent Activity</Link>
                <img src={activityIcon} alt="" className="h-[17px] w-[17px]" />
              </div>
            </div>
            <div className="h-px bg-hairline" />
            {activity.length === 0 ? (
              <div>
                <p className="text-control font-medium text-espresso">No activity yet</p>
                <p className="mt-[14px] text-small text-charcoal">Updates will appear here when you add restaurants or publish menus.</p>
              </div>
            ) : (
              <ol className="relative flex flex-col">
                <span className="absolute left-1 top-3 h-[calc(100%-48px)] w-px bg-gold opacity-[0.62]" />
                {activity.map((e, i) => (
                  <li key={i} className="flex h-[60px] items-start gap-2">
                    <span className="flex h-5 w-[9px] items-center"><span className="h-[9px] w-[9px] rounded-[5px] bg-gold" /></span>
                    <div className="flex flex-col gap-[3px]">
                      <span className="text-control font-medium text-espresso">{e.title}</span>
                      <span className="text-[12px] leading-[17px] text-charcoal">{e.code} · {timeAgo(e.at)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>

      <AddRestaurantModal
        open={adding}
        onClose={() => setAdding(false)}
        restaurants={list}
        onCreated={() => { setPage(0); load(); }}
      />
    </>
  );
}

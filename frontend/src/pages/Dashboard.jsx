import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { formatDateTime, greeting, isToday, timeAgo } from '../lib/format';
import AddRestaurantModal from '../components/AddRestaurantModal';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Table from '../components/Table';
import Toggle from '../components/Toggle';
import Topbar from '../components/Topbar';
import { useToast } from '../components/Toast';
import heroImg from '../assets/img/dashboard-hero.png';
import arrowGreen from '../assets/icons/arrow-green.svg';
import activityIcon from '../assets/icons/activity-heading.svg';
import plateIcon from '../assets/icons/plate.svg';
import rowView from '../assets/icons/row-view.svg';
import rowUpload from '../assets/icons/row-upload.svg';
import rowDisplay from '../assets/icons/row-display.svg';
import rowMore from '../assets/icons/row-more.svg';

const PAGE_SIZE = 6;

export default function Dashboard() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [restaurants, setRestaurants] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const q = (params.get('q') || '').trim().toLowerCase();

  const load = useCallback(async () => {
    try {
      setRestaurants(await api.restaurants());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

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

  async function toggleSubscription(r) {
    const next = !r.is_active;
    setRestaurants((rows) => rows.map((x) => (x.id === r.id ? { ...x, is_active: next } : x))); // optimistic
    try {
      await api.setSubscription(r.id, next);
      toast({ title: next ? 'SUBSCRIPTION ACTIVE' : 'SUBSCRIPTION PAUSED', message: `${r.name} is now ${next ? 'active' : 'inactive'}` });
    } catch (err) {
      setRestaurants((rows) => rows.map((x) => (x.id === r.id ? { ...x, is_active: r.is_active } : x)));
      toast({ title: 'COULD NOT UPDATE', message: err.message, tone: 'error' });
    }
  }

  async function remove(r) {
    if (!window.confirm(`Delete ${r.name} (${r.code}) and its menu history? This cannot be undone.`)) return;
    try {
      await api.deleteRestaurant(r.id);
      toast({ title: 'RESTAURANT DELETED', message: `${r.name} was removed` });
      load();
    } catch (err) {
      toast({ title: 'COULD NOT DELETE', message: err.message, tone: 'error' });
    }
  }

  const columns = [
    {
      key: 'name', label: 'RESTAURANT', width: 178,
      render: (r) => (
        <Link to={`/restaurants/${r.id}`} className={`flex items-center gap-2 ${r.is_active ? '' : 'opacity-[0.69]'}`}>
          <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[17px] bg-linen font-serif text-[18px] font-semibold text-brass">
            {r.name[0]}
          </span>
          <span className="truncate text-small font-medium text-espresso">{r.name}</span>
        </Link>
      ),
    },
    {
      key: 'code', label: 'ID', width: 91,
      render: (r) => (
        <span className="inline-flex h-6 items-center rounded-xl border border-gold bg-ivory px-[7px] font-mono text-[11px] font-medium text-charcoal">{r.code}</span>
      ),
    },
    {
      key: 'menu', label: 'CURRENT MENU', width: 112,
      render: (r) =>
        r.menu_image_url ? (
          <img src={r.menu_image_url} alt="" className={`h-[38px] w-[27px] rounded-[4px] object-cover ${r.is_active ? '' : 'opacity-[0.64]'}`} />
        ) : (
          <span className="flex h-[38px] w-[27px] items-center justify-center rounded-[4px] border border-dashed border-hairline text-[10px] text-taupe">—</span>
        ),
    },
    { key: 'updated', label: 'LAST UPDATED', width: 151, render: (r) => <span className="text-[11.5px] text-charcoal">{r.menu_updated_at ? formatDateTime(r.menu_updated_at) : 'No menu yet'}</span> },
    {
      key: 'subscription', label: 'SUBSCRIPTION', width: 169,
      render: (r) => (
        <span className="flex items-center gap-2">
          <Badge status={r.is_active ? 'active' : 'inactive'} />
          <Toggle checked={r.is_active} onChange={() => toggleSubscription(r)} aria-label={`Toggle subscription for ${r.name}`} />
        </span>
      ),
    },
    { key: 'actions', label: 'ACTIONS', width: 133, render: (r) => <RowActions r={r} onDelete={() => remove(r)} /> },
  ];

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
              <Table
                columns={columns}
                rows={visible}
                rowClass={() => 'last:border-b-0'}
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
                <h2 className="text-h3">Recent Activity</h2>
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

// view / upload / open display / more
function RowActions({ r, onDelete }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const toast = useToast();
  const dim = r.is_active ? '' : 'opacity-[0.67]';
  const btn = `flex h-[26px] w-6 items-center justify-center rounded hover:bg-linen ${dim}`;

  useEffect(() => {
    if (!menu) return undefined;
    const close = () => setMenu(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menu]);

  async function copyUrl() {
    const url = `${window.location.origin}/display/${r.code}`;
    try { await navigator.clipboard.writeText(url); toast({ title: 'LINK COPIED', message: url }); }
    catch { toast({ title: 'COPY FAILED', message: url, tone: 'error' }); }
  }

  return (
    <div className="relative flex items-center gap-[5px]">
      <button className={btn} title="View restaurant" aria-label="View restaurant" onClick={() => navigate(`/restaurants/${r.id}`)}>
        <img src={rowView} alt="" className="h-[15px] w-[15px]" />
      </button>
      <button className={btn} title="Upload menu" aria-label="Upload menu" onClick={() => navigate(`/restaurants/${r.id}#replace`)}>
        <img src={rowUpload} alt="" className="h-[15px] w-[15px]" />
      </button>
      <a className={btn} title="Open display" aria-label="Open display" href={`/display/${r.code}`} target="_blank" rel="noreferrer">
        <img src={rowDisplay} alt="" className="h-[15px] w-[15px]" />
      </a>
      <button className={btn} title="More" aria-label="More actions" onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }}>
        <img src={rowMore} alt="" className="h-[15px] w-[15px]" />
      </button>
      {menu && (
        <div className="absolute right-0 top-[30px] z-20 w-[170px] overflow-hidden rounded-card border border-hairline bg-ivory py-1 shadow-card">
          <button onClick={copyUrl} className="block w-full px-3 py-2 text-left text-small text-charcoal hover:bg-linen">Copy display URL</button>
          <button onClick={onDelete} className="block w-full px-3 py-2 text-left text-small text-wine hover:bg-linen">Delete restaurant</button>
        </div>
      )}
    </div>
  );
}

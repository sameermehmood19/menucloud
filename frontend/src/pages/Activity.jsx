import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatTime, timeAgo } from '../lib/format';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import PageHead from '../components/PageHead';
import Topbar from '../components/Topbar';

const LABELS = {
  restaurant_created: 'Restaurant created',
  menu_uploaded: 'Menu uploaded',
  menu_replaced: 'Menu replaced',
  subscription_activated: 'Subscription activated',
  subscription_paused: 'Subscription paused',
};

const dayLabel = (value) =>
  new Date(value).toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

// /activity: timeline of the latest events, grouped by day.
export default function Activity() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.activity().then(setEvents).catch((err) => setError(err.message));
  }, []);

  const days = useMemo(() => {
    const groups = [];
    (events || []).forEach((e) => {
      const day = dayLabel(e.at);
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(e);
      else groups.push({ day, items: [e] });
    });
    return groups;
  }, [events]);

  return (
    <>
      <Topbar title="Activity" />
      <div className="flex flex-col gap-4 px-8 pb-8 pt-6">
        <PageHead eyebrow="WORKSPACE LOG" title="Recent Activity">
          {events && <span className="caption text-brass">{events.length} EVENT{events.length === 1 ? '' : 'S'}</span>}
        </PageHead>
        {error && <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">Could not load activity: {error}</p>}
        {!events && !error && <p className="rounded-card border border-hairline bg-ivory p-8 text-small text-taupe">Loading activity…</p>}
        {events && events.length === 0 && (
          <div className="rounded-card border border-hairline bg-ivory">
            <EmptyState title="No activity yet" text="Updates will appear here when you add restaurants or publish menus." />
          </div>
        )}
        {days.map((g) => (
          <section key={g.day} className="flex flex-col gap-2">
            <p className="caption text-brass">{g.day.toUpperCase()}</p>
            <Card className="px-5 py-2">
              <ol className="relative flex flex-col">
                <span className="absolute left-1 top-6 h-[calc(100%-48px)] w-px bg-gold opacity-[0.62]" />
                {g.items.map((e, i) => (
                  <li key={`${e.type}-${e.restaurant_id}-${e.at}-${i}`} className="flex items-start gap-3 py-3">
                    <span className="flex h-5 w-[9px] items-center"><span className="h-[9px] w-[9px] rounded-[5px] bg-gold" /></span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                      <div>
                        <p className="text-control font-medium text-espresso">{LABELS[e.type]}</p>
                        <p className="text-small text-charcoal">
                          <Link to={`/restaurants/${e.restaurant_id}`} className="font-medium text-forest hover:underline">{e.name}</Link>
                          <span className="font-mono text-[11px] text-brass"> · {e.code}</span>
                        </p>
                      </div>
                      <span className="text-small text-charcoal">{formatTime(e.at)} · {timeAgo(e.at)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </section>
        ))}
      </div>
    </>
  );
}

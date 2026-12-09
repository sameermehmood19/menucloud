import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { copyText, displayUrl } from '../lib/copy';
import { formatDateTime } from '../lib/format';
import Badge from './Badge';
import ConfirmModal from './ConfirmModal';
import EditRestaurantModal from './EditRestaurantModal';
import Table from './Table';
import Toggle from './Toggle';
import { useToast } from './Toast';
import rowView from '../assets/icons/row-view.svg';
import rowUpload from '../assets/icons/row-upload.svg';
import rowDisplay from '../assets/icons/row-display.svg';
import rowMore from '../assets/icons/row-more.svg';

// The restaurant table used by the Dashboard and the Restaurants page.
// It owns the row buttons: view, upload, open display, and the "more" menu (edit / copy / delete).
// setRows updates the parent list; reload re-fetches it.
export default function RestaurantTable({ rows, setRows, reload, empty, footer }) {
  const toast = useToast();
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);

  async function toggleSubscription(r) {
    const next = !r.is_active;
    const patch = (value) => setRows((list) => list.map((x) => (x.id === r.id ? { ...x, is_active: value } : x)));
    patch(next); // optimistic
    try {
      await api.setSubscription(r.id, next);
      toast({ title: next ? 'SUBSCRIPTION ACTIVE' : 'SUBSCRIPTION PAUSED', message: `${r.name} is now ${next ? 'active' : 'inactive'}` });
    } catch (err) {
      patch(r.is_active);
      toast({ title: 'COULD NOT UPDATE', message: err.message, tone: 'error' });
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api.deleteRestaurant(deleting.id);
      toast({ title: 'RESTAURANT DELETED', message: `${deleting.name} was removed` });
      setDeleting(null);
      reload();
    } catch (err) {
      toast({ title: 'COULD NOT DELETE', message: err.message, tone: 'error' });
    } finally {
      setBusy(false);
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
    { key: 'actions', label: 'ACTIONS', width: 133, render: (r) => <RowActions r={r} onEdit={() => setEditing(r)} onDelete={() => setDeleting(r)} /> },
  ];

  return (
    <>
      <Table columns={columns} rows={rows} rowClass={() => 'last:border-b-0'} empty={empty} footer={footer} />
      <ConfirmModal
        open={!!deleting}
        title="Delete Restaurant?"
        message={deleting ? `${deleting.name} (${deleting.code}) and its whole menu history will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete Restaurant"
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => !busy && setDeleting(null)}
      />
      <EditRestaurantModal restaurant={editing} onClose={() => setEditing(null)} onSaved={reload} />
    </>
  );
}

// view / upload / open display / more
function RowActions({ r, onEdit, onDelete }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [menu, setMenu] = useState(null); // { top, right } of the open dropdown, in screen pixels
  const dim = r.is_active ? '' : 'opacity-[0.67]';
  const btn = `flex h-[26px] w-6 items-center justify-center rounded hover:bg-linen ${dim}`;
  const item = 'block w-full px-3 py-2 text-left text-small hover:bg-linen';

  useEffect(() => {
    if (!menu) return undefined;
    const close = () => setMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true); // the page scrolls inside a div, so listen in the capture phase
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [menu]);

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
      <button className={btn} title="More" aria-label="More actions" onClick={(e) => {
        e.stopPropagation();
        const box = e.currentTarget.getBoundingClientRect();
        setMenu((m) => (m ? null : { top: box.bottom + 4, right: window.innerWidth - box.right }));
      }}>
        <img src={rowMore} alt="" className="h-[15px] w-[15px]" />
      </button>
      {menu && (
        // fixed, so the table's overflow-hidden cannot cut it off
        <div style={{ top: menu.top, right: menu.right }} className="fixed z-20 w-[170px] overflow-hidden rounded-card border border-hairline bg-ivory py-1 shadow-card">
          <button onClick={onEdit} className={`${item} text-charcoal`}>Edit restaurant</button>
          <button onClick={() => copyText(displayUrl(r.code), toast)} className={`${item} text-charcoal`}>Copy display URL</button>
          <button onClick={onDelete} className={`${item} text-wine`}>Delete restaurant</button>
        </div>
      )}
    </div>
  );
}

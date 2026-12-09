import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import useRestaurants from '../lib/useRestaurants';
import { copyText } from '../lib/copy';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import Input from '../components/Input';
import Modal, { ModalClose } from '../components/Modal';
import PageHead from '../components/PageHead';
import useQuery from '../lib/useQuery';
import Topbar from '../components/Topbar';
import { useToast } from '../components/Toast';
import copyIcon from '../assets/icons/copy.svg';
import externalIcon from '../assets/icons/external.svg';

const BASE_KEY = 'menucloud_base_url';

// QR code of a URL as an <img> (drawn locally, nothing is sent anywhere).
function Qr({ url, size, className = '' }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(url, { width: size * 2, margin: 1, color: { dark: '#141210', light: '#FAF7F2' } }).then((d) => alive && setSrc(d));
    return () => { alive = false; };
  }, [url, size]);
  return src ? <img src={src} alt={`QR code for ${url}`} width={size} height={size} className={className} /> : <span style={{ width: size, height: size }} className="block" />;
}

function status(r) {
  if (!r.is_active) return { badge: <Badge status="inactive">Paused</Badge>, note: 'Subscription inactive: the display shows a paused screen.' };
  if (!r.menu_image_url) return { badge: <Badge status="inactive">No menu</Badge>, note: 'Upload a menu to take this display live.' };
  return { badge: <Badge status="live" />, note: 'Showing the current menu.' };
}

// /displays: the public display URL of every restaurant, with copy, open and a QR code for phones.
export default function Displays() {
  const toast = useToast();
  const { restaurants, error } = useRestaurants();
  const term = useQuery();
  const [base, setBase] = useState(() => localStorage.getItem(BASE_KEY) || window.location.origin);
  const [big, setBig] = useState(null);

  const cleanBase = base.trim().replace(/\/+$/, '') || window.location.origin;
  const urlFor = (r) => `${cleanBase}/display/${r.code}`;
  const list = useMemo(
    () => (restaurants || []).filter((r) => !term || r.name.toLowerCase().includes(term) || r.code.toLowerCase().includes(term)),
    [restaurants, term]
  );

  function changeBase(value) {
    setBase(value);
    localStorage.setItem(BASE_KEY, value);
  }

  return (
    <>
      <Topbar title="Displays" />
      <div className="flex flex-col gap-4 px-8 pb-8 pt-6">
        <PageHead eyebrow="SCREENS" title="Display Links" />

        <Card className="flex flex-wrap items-end gap-4 p-4">
          <Input id="base-url" label="ADDRESS USED FOR LINKS AND QR CODES" value={base} onChange={(e) => changeBase(e.target.value)} className="min-w-[280px] flex-1" spellCheck={false} />
          <Button variant="outline" onClick={() => changeBase(window.location.origin)}>Reset</Button>
          <p className="w-full text-small text-charcoal">
            A phone cannot open <span className="font-mono">localhost</span>. For a phone demo, enter the laptop’s network address (for example <span className="font-mono">http://192.168.1.20:5173</span>) or the server’s public address.
          </p>
        </Card>

        {error && <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">Could not load displays: {error}</p>}
        {!restaurants && !error && <p className="rounded-card border border-hairline bg-ivory p-8 text-small text-taupe">Loading displays…</p>}
        {restaurants && list.length === 0 && (
          <div className="rounded-card border border-hairline bg-ivory">
            <EmptyState
              title={restaurants.length === 0 ? 'No displays yet' : 'No matching displays'}
              text={restaurants.length === 0 ? 'Every restaurant gets a display link as soon as it is added.' : 'Try a different name or ID.'}
            />
          </div>
        )}

        <div className="flex flex-col gap-3">
          {list.map((r) => {
            const url = urlFor(r);
            const st = status(r);
            return (
              <Card key={r.id} tone="ivory" className="flex flex-wrap items-center gap-4 p-4">
                <button onClick={() => setBig(r)} title="Show larger QR code" aria-label={`Show larger QR code for ${r.name}`} className="shrink-0 rounded-card border border-hairline p-1 hover:border-gold">
                  <Qr url={url} size={96} />
                </button>
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-control font-medium text-espresso">{r.name}</span>
                    <span className="inline-flex h-6 items-center rounded-xl border border-gold bg-ivory px-[7px] font-mono text-[11px] font-medium text-charcoal">{r.code}</span>
                    {st.badge}
                  </div>
                  <p className="mt-2 break-all font-mono text-[12px] text-forest">{url}</p>
                  <p className="mt-1 text-small text-charcoal">{st.note}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" onClick={() => copyText(url, toast)}>
                    Copy
                    <img src={copyIcon} alt="" className="h-4 w-4" />
                  </Button>
                  <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-[42px] items-center justify-center gap-[9px] whitespace-nowrap rounded-pill bg-forest px-6 text-control font-medium text-ivory hover:bg-[#2a4d3d]">
                    Open display
                    <img src={externalIcon} alt="" className="h-[17px] w-[17px] invert" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <Modal open={!!big} onClose={() => setBig(null)}>
        {big && (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex w-full items-start justify-between text-left">
              <div>
                <p className="eyebrow">{big.code}</p>
                <h2 className="text-h2">{big.name}</h2>
              </div>
              <ModalClose onClick={() => setBig(null)} />
            </div>
            <Qr url={urlFor(big)} size={300} className="rounded-card border border-hairline" />
            <p className="break-all font-mono text-[12px] text-forest">{urlFor(big)}</p>
            <p className="text-small text-charcoal">Scan with a phone camera to open this display.</p>
          </div>
        )}
      </Modal>
    </>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { formatTime } from '../lib/format';
import leafDisplay from '../assets/icons/leaf-display.svg';
import leafLoading from '../assets/icons/leaf-loading.svg';
import leafNoMenu from '../assets/icons/leaf-nomenu.svg';
import lockIcon from '../assets/icons/lock.svg';
import noMenuImg from '../assets/img/nomenu-backdrop.png';

const POLL_MS = 10000; // fallback: ask the server every 10 s even if SSE is silent

// Public full-screen display. No admin UI. Sizes use vmin so one layout fits TV, portrait and tablet.
export default function Display() {
  const code = useParams().code.toUpperCase();
  const [state, setState] = useState({ status: 'loading' }); // loading | menu | nomenu | inactive | notfound
  const [name, setName] = useState('');
  const [layers, setLayers] = useState({ current: null, previous: null }); // crossfade
  const [offline, setOffline] = useState(false);
  const [fresh, setFresh] = useState(false);
  const shownUrl = useRef(null); // url of the menu currently on screen
  const requestId = useRef(0); // only the newest response may change the screen

  const showMenu = useCallback((menu) => {
    if (menu.image_url === shownUrl.current) return;
    // Preload first so the fade never shows a half-loaded image.
    const img = new Image();
    img.onload = () => {
      const isUpdate = shownUrl.current !== null;
      shownUrl.current = menu.image_url;
      setLayers((l) => ({ previous: l.current, current: { url: menu.image_url, visible: !isUpdate } }));
      if (isUpdate) {
        requestAnimationFrame(() => requestAnimationFrame(() => setLayers((l) => (l.current ? { ...l, current: { ...l.current, visible: true } } : l))));
        setTimeout(() => setLayers((l) => ({ ...l, previous: null })), 1400);
        setFresh(true);
        setTimeout(() => setFresh(false), 5000);
      } else {
        requestAnimationFrame(() => setLayers((l) => ({ ...l, current: { ...l.current, visible: true } })));
      }
    };
    img.src = menu.image_url; // if it fails we simply try again on the next poll
  }, []);

  const refresh = useCallback(async () => {
    const mine = ++requestId.current;
    try {
      const data = await api.publicRestaurant(code);
      if (mine !== requestId.current) return; // a newer request already answered
      setOffline(false);
      setName(data.name);
      if (!data.is_active) { shownUrl.current = null; setLayers({ current: null, previous: null }); setState({ status: 'inactive' }); }
      else if (!data.menu) { shownUrl.current = null; setLayers({ current: null, previous: null }); setState({ status: 'nomenu' }); }
      else { setState({ status: 'menu', updatedAt: data.menu.uploaded_at }); showMenu(data.menu); }
    } catch (err) {
      if (mine !== requestId.current) return;
      if (err.status === 404) setState({ status: 'notfound' });
      else setOffline(true); // keep showing the last menu, show "Reconnecting..."
    }
  }, [code, showMenu]);

  useEffect(() => {
    document.title = `${code} · MenuCloud`;
    refresh();
    const poll = setInterval(refresh, POLL_MS);

    // Instant updates: the server pushes "menu-updated" when an admin publishes.
    const events = new EventSource(`/api/events/${code}`);
    events.addEventListener('menu-updated', refresh);
    events.addEventListener('open', refresh); // also catches changes missed while disconnected
    const goOffline = () => setOffline(true);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', refresh);

    return () => {
      clearInterval(poll);
      events.close();
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', refresh);
    };
  }, [code, refresh]);

  const root = 'fixed inset-0 overflow-hidden bg-espresso text-ivory';

  if (state.status === 'loading') {
    return (
      <div className={`${root} flex flex-col items-center justify-center gap-[1.85vmin]`}>
        <img src={leafLoading} alt="" style={{ width: '6.3vmin', height: '6.3vmin' }} />
        <p className="px-4 text-center font-serif font-semibold italic text-ivory" style={{ fontSize: '5.1vmin', lineHeight: 1.2 }}>
          Preparing today's menu...
        </p>
        <div className="relative h-[2px] w-[20vmin] max-w-[224px] overflow-hidden bg-charcoal">
          <div className="absolute h-[2px] w-[53%] animate-loadbar rounded-[1px] bg-gold" />
        </div>
      </div>
    );
  }

  if (state.status === 'inactive' || state.status === 'notfound') {
    const notFound = state.status === 'notfound';
    return (
      <div className={`${root} flex flex-col items-center justify-center gap-[1.85vmin] px-6 text-center`}>
        <img src={lockIcon} alt="" style={{ width: '4.8vmin', height: '4.8vmin' }} />
        <h1 className="font-serif font-semibold text-ivory" style={{ fontSize: '5.5vmin', lineHeight: 1.2, letterSpacing: '-0.236px' }}>
          {notFound ? 'This display could not be found' : 'This display is currently paused'}
        </h1>
        <p className="text-taupe" style={{ fontSize: '1.76vmin', lineHeight: 1.4 }}>
          {notFound ? `There is no restaurant with the code ${code}` : 'Please contact the administrator'}
        </p>
      </div>
    );
  }

  if (state.status === 'nomenu') {
    return (
      <div className={`${root} flex flex-col items-center justify-center px-6 text-center`}>
        <img src={noMenuImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div
          className="absolute inset-0"
          style={{ backgroundImage: 'linear-gradient(90deg, rgba(20,18,16,0.96) 0%, rgba(20,18,16,0.74) 47%, rgba(20,18,16,0.55) 100%)' }}
        />
        <div className="relative flex flex-col items-center gap-[1.85vmin]">
          <img src={leafNoMenu} alt="" style={{ width: '4.1vmin', height: '4.1vmin' }} />
          <p className="font-medium uppercase text-gold" style={{ fontSize: '1.2vmin', letterSpacing: '0.37em' }}>{name}</p>
          <h1 className="font-serif font-semibold text-ivory" style={{ fontSize: '9.2vmin', lineHeight: 1.12, letterSpacing: '-0.01em' }}>
            Menu Coming Soon
          </h1>
          <div className="h-px w-[58px] bg-gold" />
          <p className="font-script text-gold" style={{ fontSize: '4.4vmin', lineHeight: 1.27 }}>Good food is worth the wait</p>
        </div>
      </div>
    );
  }

  // status === 'menu'
  const layer = (l, opacity) =>
    l && (
      <div key={l.url} className="absolute inset-0 transition-opacity duration-[1200ms]" style={{ opacity }}>
        <img src={l.url} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-[18px]" />
        <div className="absolute inset-0 bg-espresso/[0.42]" />
        <img src={l.url} alt={`${name} menu`} className="absolute inset-0 h-full w-full object-contain" />
      </div>
    );

  return (
    <div className={root}>
      {layer(layers.previous, 1)}
      {layer(layers.current, layers.current?.visible ? 1 : 0)}

      {/* Identity (bottom left) */}
      <div className="absolute flex items-center gap-[0.65vmin] opacity-60" style={{ left: '3.2vmin', bottom: '1.9vmin' }}>
        <img src={leafDisplay} alt="" style={{ width: '2vmin', height: '2vmin' }} />
        <span className="font-serif font-semibold text-ivory" style={{ fontSize: '2.4vmin', lineHeight: 1.1 }}>{name}</span>
      </div>

      {/* Live status (bottom right) */}
      <div className="absolute flex items-center gap-[0.8vmin] opacity-60" style={{ right: '3.2vmin', bottom: '2.2vmin' }}>
        {!offline && (
          <>
            <span className="rounded bg-sage" style={{ width: '0.6vmin', height: '0.6vmin' }} />
            <span className="font-medium text-ivory" style={{ fontSize: 'max(9px,1.02vmin)', letterSpacing: '1.7px' }}>LIVE</span>
            <span className="h-[10px] w-px bg-gold opacity-65" />
          </>
        )}
        <span className="text-ivory" style={{ fontSize: 'max(11px,1.2vmin)' }}>Updated {formatTime(state.updatedAt)}</span>
      </div>

      {/* Toasts (top centre) */}
      <div className="pointer-events-none absolute inset-x-0 top-[19px] flex justify-center">
        {offline ? (
          <div className="animate-slideIn rounded-[19px] bg-wine px-[15px] py-[9px] text-[14px] leading-[19px] text-ivory">Reconnecting...</div>
        ) : (
          fresh && (
            <div className="animate-slideIn whitespace-nowrap rounded-[19px] border border-gold bg-espresso px-[15px] py-[9px] text-[14px] leading-[19px] text-gold">
              ✦ Fresh menu just arrived
            </div>
          )
        )}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api';
import { formatDateTime } from '../lib/format';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Toggle from '../components/Toggle';
import Topbar from '../components/Topbar';
import { useToast } from '../components/Toast';
import bannerImg from '../assets/img/detail-banner.png';
import copyIcon from '../assets/icons/copy.svg';
import externalIcon from '../assets/icons/external.svg';
import clockIcon from '../assets/icons/clock.svg';
import uploadIcon from '../assets/icons/upload-cloud.svg';

const MAX_BYTES = 10 * 1024 * 1024;

export default function RestaurantDetail() {
  const { id } = useParams();
  const { hash } = useLocation();
  const toast = useToast();
  const [restaurant, setRestaurant] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  // upload state
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [fileError, setFileError] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);
  const replaceRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [r, h] = await Promise.all([api.restaurant(id), api.history(id)]);
      setRestaurant(r);
      setHistory(h.menus);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  // "upload" icon on the dashboard links here with #replace
  useEffect(() => {
    if (restaurant && hash === '#replace') replaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [restaurant, hash]);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function choose(f) {
    setFileError('');
    if (!f) return;
    if (!['image/jpeg', 'image/png'].includes(f.type)) return setFileError('Only JPG or PNG images are allowed.');
    if (f.size > MAX_BYTES) return setFileError('That file is larger than 10 MB.');
    setFile(f);
    setProgress(0);
    setPreview(URL.createObjectURL(f));
    return undefined;
  }

  async function publish() {
    if (!file || uploading) return;
    setUploading(true);
    setProgress(0);
    try {
      const result = await api.uploadMenu(id, file, setProgress);
      setProgress(100);
      toast({
        title: 'MENU PUBLISHED',
        message: result.notified ? `${restaurant.name} display updated` : `${restaurant.name} saved (display will refresh within 10 s)`,
      });
      setFile(null);
      setPreview('');
      await load();
    } catch (err) {
      setFileError(err.message);
      toast({ title: 'UPLOAD FAILED', message: err.message, tone: 'error' });
    } finally {
      setUploading(false);
    }
  }

  async function toggleSubscription(next) {
    setRestaurant((r) => ({ ...r, is_active: next })); // optimistic
    try {
      await api.setSubscription(id, next);
    } catch (err) {
      setRestaurant((r) => ({ ...r, is_active: !next }));
      toast({ title: 'COULD NOT UPDATE', message: err.message, tone: 'error' });
    }
  }

  async function copyUrl() {
    const url = `${window.location.origin}/display/${restaurant.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast({ title: 'LINK COPIED', message: url });
    } catch {
      toast({ title: 'COPY FAILED', message: url, tone: 'error' });
    }
  }

  if (error) {
    return (
      <>
        <Topbar title="Restaurants" />
        <div className="p-8">
          <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">{error}</p>
          <Link to="/dashboard" className="mt-4 inline-block text-control font-medium text-forest hover:underline">← Back to dashboard</Link>
        </div>
      </>
    );
  }
  if (!restaurant) {
    return (
      <>
        <Topbar title="Restaurants" />
        <p className="p-8 text-small text-taupe">Loading restaurant…</p>
      </>
    );
  }

  const live = restaurant.is_active && !!restaurant.menu_image_url;
  const activeMenu = history.find((m) => m.is_active);

  return (
    <>
      <Topbar title="Restaurants" />
      <div className="flex flex-col gap-[18px] px-8 pb-8 pt-5">
        {/* Banner */}
        <section className="relative flex min-h-[171px] flex-wrap items-end justify-between gap-4 overflow-hidden rounded-card bg-espresso px-[25px] pb-[16px] pt-[16px]">
          <img src={bannerImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div
            className="absolute inset-0"
            style={{ backgroundImage: 'linear-gradient(90deg, rgba(20,18,16,0.98) 0%, rgba(20,18,16,0.83) 29%, rgba(20,18,16,0.37) 59%, rgba(20,18,16,0.41) 84%, rgba(20,18,16,0.69) 100%)' }}
          />
          <div className="relative flex flex-col gap-[3px] self-start">
            <p className="text-[12px] leading-[17px] text-linen">
              <Link to="/dashboard" className="hover:underline">Restaurants</Link> / {restaurant.name}
            </p>
            <h2 className="text-[49px] leading-[44px] tracking-[-0.196px] text-ivory">{restaurant.name}</h2>
            <p className="font-serif text-[32px] font-semibold italic leading-[33px] tracking-[-0.32px] text-gold">Menu management</p>
            <div className="flex items-center gap-[9px] pt-[5px]">
              <span className="inline-flex h-[27px] items-center rounded-[14px] border border-gold bg-espresso px-[10px] font-mono text-[11px] font-medium text-gold">
                {restaurant.code}
              </span>
              <Badge status={restaurant.is_active ? 'active' : 'inactive'} />
              <Toggle checked={restaurant.is_active} onChange={toggleSubscription} tone="sage" aria-label="Toggle subscription" />
            </div>
          </div>
          <div className="relative flex flex-col gap-[7px]">
            <p className="text-eyebrow font-medium text-gold">PUBLIC DISPLAY</p>
            <div className="flex items-center gap-[10px]">
              <button
                onClick={copyUrl}
                title="Copy display URL"
                className="flex h-[42px] w-[190px] items-center justify-between rounded-pill border border-gold bg-espresso px-[13px] font-mono text-[11px] font-medium text-ivory"
              >
                {copied ? 'Copied!' : `/display/${restaurant.code}`}
                <img src={copyIcon} alt="" className="h-4 w-4" />
              </button>
              <a
                href={`/display/${restaurant.code}`}
                target="_blank"
                rel="noreferrer"
                className="flex h-[42px] w-[160px] items-center justify-center gap-[9px] rounded-pill bg-gold text-control font-medium text-espresso hover:bg-[#d4b67d]"
              >
                Open Display
                <img src={externalIcon} alt="" className="h-[17px] w-[17px]" />
              </a>
            </div>
          </div>
        </section>

        {/* Current menu + replace */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,643fr)_minmax(0,465fr)]">
          <Card className="flex flex-col gap-[10px] px-[18px] py-4">
            <div className="flex h-[34px] items-center justify-between">
              <h2 className="text-h3">Current Menu</h2>
              {live && <Badge status="live" />}
            </div>
            <div className="flex h-[309px] items-center justify-center rounded-card border border-hairline bg-ivory p-3">
              {restaurant.menu_image_url ? (
                <div className="rounded-[3px] border border-gold bg-espresso p-[4px] shadow-card">
                  <img src={restaurant.menu_image_url} alt={`${restaurant.name} current menu`} className="block max-h-[278px] max-w-full rounded-[2px] object-contain" />
                </div>
              ) : (
                <p className="text-small text-taupe">No menu uploaded yet. Drop an image on the right to publish one.</p>
              )}
            </div>
            <div className="flex h-[18px] items-center gap-[7px]">
              <img src={clockIcon} alt="" className="h-[14px] w-[14px]" />
              <span className="text-small text-charcoal">
                {restaurant.menu_updated_at
                  ? `${restaurant.is_active ? 'Live since' : 'Paused · last updated'} ${formatDateTime(restaurant.menu_updated_at)}`
                  : 'Nothing published yet'}
              </span>
            </div>
          </Card>

          <Card ref={replaceRef} id="replace" className="flex flex-col gap-3 px-[18px] py-4">
            <div className="flex flex-col gap-[3px]">
              <p className="eyebrow">UPDATE</p>
              <h2 className="text-h3">Replace Menu</h2>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
              className={`flex h-[128px] flex-col items-center justify-center gap-[7px] rounded-card border border-dashed border-gold px-2 text-center transition-colors ${dragging ? 'bg-linen' : 'bg-ivory'}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[18px] bg-linen">
                <img src={uploadIcon} alt="" className="h-[22px] w-[22px]" />
              </span>
              <p className="text-control font-medium text-charcoal">
                Drop menu image here or{' '}
                <button type="button" onClick={() => inputRef.current.click()} className="text-forest underline">browse</button>
              </p>
              <p className="text-small text-charcoal">JPG or PNG · max 10MB</p>
              <input ref={inputRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(e) => { choose(e.target.files[0]); e.target.value = ''; }} />
            </div>
            {fileError && <p role="alert" className="text-small text-wine">{fileError}</p>}

            {file && (
              <div className="flex flex-col gap-[9px] rounded-card border border-hairline bg-ivory px-3 py-[10px]">
                <div className="flex items-center justify-between">
                  <div className="flex min-w-0 items-center gap-[9px]">
                    <img src={preview} alt="" className="h-[41px] w-[29px] shrink-0 rounded-[4px] object-cover" />
                    <div className="min-w-0">
                      <p className="truncate text-control font-medium text-espresso">{file.name}</p>
                      <p className="text-[12px] leading-4 text-charcoal">{uploading ? 'Uploading…' : `Ready to publish · ${(file.size / 1024 / 1024).toFixed(2)} MB`}</p>
                    </div>
                  </div>
                  <span className="text-control font-medium text-forest">{uploading || progress ? `${progress}%` : ''}</span>
                </div>
                <div className="h-[5px] rounded-[3px] bg-hairline">
                  <div className="h-[5px] rounded-[3px] bg-gold transition-[width]" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <Button arrow disabled={!file || uploading} onClick={publish} className="w-full">
              {uploading ? 'Publishing…' : 'Publish New Menu'}
            </Button>
            <div className="flex h-[18px] items-center gap-[6px]">
              <img src={clockIcon} alt="" className="h-[14px] w-[14px]" />
              <span className="text-small text-charcoal">Display updates automatically within seconds</span>
            </div>
          </Card>
        </div>

        {/* History */}
        <section className="flex flex-col gap-[10px]">
          <div className="flex h-[34px] items-center justify-between">
            <h2 className="text-h3">Menu History</h2>
            <span className="caption text-brass">{history.length} VERSION{history.length === 1 ? '' : 'S'}</span>
          </div>
          {history.length === 0 ? (
            <Card className="px-3 py-6 text-small text-taupe">No menus yet. Published menus will be listed here.</Card>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {history.map((m, i) => (
                <Card key={m.id} className="flex h-[82px] items-center justify-between px-3">
                  <div className="flex items-center gap-[10px]">
                    <img src={m.image_url} alt="" className="h-[55px] w-9 rounded-[4px] object-cover" />
                    <div className="flex flex-col gap-1">
                      <span className="text-control font-medium text-espresso">Version {history.length - i}</span>
                      <span className="text-small text-charcoal">{formatDateTime(m.uploaded_at)}</span>
                    </div>
                  </div>
                  <Badge status={m.id === activeMenu?.id ? 'active' : 'replaced'} />
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

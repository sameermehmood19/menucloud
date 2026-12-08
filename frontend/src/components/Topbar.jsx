import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import searchIcon from '../assets/icons/search.svg';
import bellIcon from '../assets/icons/bell.svg';

// Ivory bar: page title on the left; search, bell and optional actions on the right.
// Search text lives in the URL (?q=) so the dashboard table can filter by it.
export default function Topbar({ title, children }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function onSearch(e) {
    const q = e.target.value;
    if (pathname !== '/dashboard') return navigate(q ? `/dashboard?q=${encodeURIComponent(q)}` : '/dashboard');
    setParams(q ? { q } : {}, { replace: true });
    return undefined;
  }

  return (
    <header className="relative flex h-[76px] shrink-0 items-center justify-between gap-4 px-8">
      <h1 className="text-[33px] leading-[38px]">{title}</h1>
      <div className="flex items-center gap-3">
        <label className="hidden h-[42px] w-[278px] items-center gap-[9px] rounded-pill border border-hairline bg-ivory px-[14px] focus-within:border-gold lg:flex">
          <img src={searchIcon} alt="" className="h-[18px] w-[18px]" />
          <input
            value={params.get('q') || ''}
            onChange={onSearch}
            placeholder="Search restaurants or menus"
            className="w-full bg-transparent text-small text-charcoal outline-none placeholder:text-taupe"
          />
        </label>
        <span className="relative flex h-[42px] w-[42px] items-center justify-center rounded-pill border border-hairline bg-ivory" aria-label="Notifications">
          <img src={bellIcon} alt="" className="h-[18px] w-[18px]" />
          <span className="absolute left-[28px] top-2 h-[5px] w-[5px] rounded-[3px] bg-brass" />
        </span>
        {children}
      </div>
      <div className="absolute bottom-0 left-0 h-px w-full bg-hairline" />
    </header>
  );
}

import { NavLink, useNavigate } from 'react-router-dom';
import { auth } from '../api';
import leafGold from '../assets/icons/leaf-gold.svg';
import dashboardIdle from '../assets/icons/nav-dashboard.svg';
import dashboardActive from '../assets/icons/nav-dashboard-active.svg';
import restaurantsIdle from '../assets/icons/nav-restaurants.svg';
import restaurantsActive from '../assets/icons/nav-restaurants-active.svg';
import menusIdle from '../assets/icons/nav-menus.svg';
import menusActive from '../assets/icons/nav-menus-active.svg';
import displaysIdle from '../assets/icons/nav-displays.svg';
import displaysActive from '../assets/icons/nav-displays-active.svg';
import activityIdle from '../assets/icons/nav-activity.svg';
import activityActive from '../assets/icons/nav-activity-active.svg';
import settingsIdle from '../assets/icons/nav-settings.svg';
import settingsActive from '../assets/icons/nav-settings-active.svg';
import logoutIcon from '../assets/icons/logout.svg';

// NavLink highlights the current page (/restaurants also stays lit on /restaurants/:id).
const items = [
  { label: 'Dashboard', to: '/dashboard', idle: dashboardIdle, active: dashboardActive },
  { label: 'Restaurants', to: '/restaurants', idle: restaurantsIdle, active: restaurantsActive },
  { label: 'Menus', to: '/menus', idle: menusIdle, active: menusActive },
  { label: 'Displays', to: '/displays', idle: displaysIdle, active: displaysActive },
  { label: 'Activity', to: '/activity', idle: activityIdle, active: activityActive },
  { label: 'Settings', to: '/settings', idle: settingsIdle, active: settingsActive },
];

const row = 'relative flex h-[45px] items-center gap-[11px] rounded-card px-3 text-control font-medium';

export default function Sidebar() {
  const navigate = useNavigate();
  const admin = auth.admin;
  const name = admin ? admin.email.split('@')[0] : 'Admin';

  function logout() {
    auth.clear();
    navigate('/login', { replace: true });
  }

  return (
    <aside className="hidden h-screen w-[248px] shrink-0 flex-col justify-between bg-espresso px-5 py-6 md:flex">
      <div className="flex flex-col gap-6">
        <div className="flex h-[52px] items-center gap-2 px-2">
          <img src={leafGold} alt="" className="h-[27px] w-[27px]" />
          <span className="font-serif text-[34px] font-semibold leading-[38px] text-ivory">MenuCloud</span>
        </div>
        <div className="h-px bg-gold opacity-[0.36]" />
        <nav className="flex flex-col gap-[6px]">
          <div className="flex h-7 items-center px-3 caption text-gold">WORKSPACE</div>
          {items.map((item) => (
            <NavLink key={item.label} to={item.to}>
              {({ isActive }) => (
                <span className={`${row} ${isActive ? 'bg-charcoal text-gold' : 'text-linen hover:bg-charcoal/60'}`}>
                  {isActive && <span className="absolute left-0 top-[10.5px] h-6 w-[2px] rounded-[1px] bg-gold" />}
                  <img src={isActive ? item.active : item.idle} alt="" className="h-[18px] w-[18px]" />
                  {item.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-col gap-[10px]">
        <div className="h-px bg-gold opacity-40" />
        <div className="flex h-[54px] items-center gap-[10px] px-2">
          <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[19px] bg-charcoal font-serif text-[20px] font-semibold uppercase text-gold">
            {name[0]}
          </span>
          <div className="min-w-0">
            <p className="truncate text-control font-medium capitalize text-ivory">{name}</p>
            <p className="text-[12px] leading-[17px] text-gold">Workspace admin</p>
          </div>
        </div>
        <button onClick={logout} className="flex h-10 items-center gap-[10px] rounded-card px-[10px] text-control font-medium text-linen hover:bg-charcoal/60">
          <img src={logoutIcon} alt="" className="h-[18px] w-[18px]" />
          Logout
        </button>
      </div>
    </aside>
  );
}

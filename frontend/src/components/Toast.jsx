import { createContext, useCallback, useContext, useState } from 'react';
import checkIcon from '../assets/icons/toast-check.svg';
import dismissIcon from '../assets/icons/toast-dismiss.svg';
import errorIcon from '../assets/icons/error.svg';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

// Dark toast with a gold border (top right). Use: toast({ title, message, tone: 'error' })
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (t) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((list) => [...list, { id, ...t }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-6 top-6 z-50 flex flex-col gap-3">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex min-h-[66px] w-[350px] max-w-[calc(100vw-48px)] animate-slideIn items-center gap-[11px] rounded-card border bg-espresso px-[14px] shadow-card ${
              t.tone === 'error' ? 'border-wine' : 'border-gold'
            }`}
          >
            <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[17px] bg-charcoal">
              <img src={t.tone === 'error' ? errorIcon : checkIcon} alt="" className="h-[19px] w-[19px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className={`caption ${t.tone === 'error' ? 'text-[#d98a8a]' : 'text-gold'}`}>{t.title}</p>
              <p className="text-small text-ivory">{t.message}</p>
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss">
              <img src={dismissIcon} alt="" className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

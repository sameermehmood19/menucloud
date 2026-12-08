// "08 Dec 2026 · 3:24 PM"
export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${date} · ${formatTime(d)}`;
}

// "3:24 PM"
export function formatTime(value) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// "2 min ago"
export function timeAgo(value) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export function isToday(value) {
  return !!value && new Date(value).toDateString() === new Date().toDateString();
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'GOOD MORNING' : h < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
}

// REST001 -> next preview code (the server decides the real one)
export function nextCode(restaurants) {
  const max = restaurants.reduce((m, r) => Math.max(m, r.id), 0);
  return 'REST' + String(max + 1).padStart(3, '0');
}

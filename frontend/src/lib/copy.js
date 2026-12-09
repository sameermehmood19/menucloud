// Full public URL of a restaurant's display page.
export const displayUrl = (code) => `${window.location.origin}/display/${code}`;

// navigator.clipboard only exists on https or localhost. The demo may run on plain http://<ip>,
// so fall back to the old textarea + execCommand trick.
async function writeClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // permission refused or page not focused: use the fallback below
  }
  const box = document.createElement('textarea');
  box.value = text;
  box.style.position = 'fixed';
  box.style.opacity = '0';
  document.body.appendChild(box);
  box.select();
  const ok = document.execCommand('copy');
  box.remove();
  if (!ok) throw new Error('copy failed');
}

// Copies text and shows a toast (toast = the function from useToast()). Returns true on success.
export async function copyText(text, toast) {
  try {
    await writeClipboard(text);
    toast({ title: 'LINK COPIED', message: text });
    return true;
  } catch {
    toast({ title: 'COPY FAILED', message: text, tone: 'error' });
    return false;
  }
}

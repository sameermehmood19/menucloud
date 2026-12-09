import { useEffect, useState } from 'react';
import { api, auth } from '../api';
import pkg from '../../package.json';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import PageHead from '../components/PageHead';
import Topbar from '../components/Topbar';
import { useToast } from '../components/Toast';

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hairline py-3 last:border-b-0">
      <span className="caption text-brass">{label}</span>
      <span className="break-all text-right text-control font-medium text-espresso">{value}</span>
    </div>
  );
}

// /settings: who is logged in, change password, app info.
export default function Settings() {
  const toast = useToast();
  const admin = auth.admin;
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState(null);
  const [infoError, setInfoError] = useState('');

  useEffect(() => {
    api.info().then(setInfo).catch((err) => setInfoError(err.message));
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.current) next.current = 'Enter your current password.';
    if (form.next.length < 8) next.next = 'Use at least 8 characters.';
    else if (form.next === form.current) next.next = 'Choose a different password.';
    if (form.confirm !== form.next) next.confirm = 'The two passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await api.changePassword(form.current, form.next);
      setForm({ current: '', next: '', confirm: '' });
      toast({ title: 'PASSWORD CHANGED', message: 'Use the new password next time you sign in.' });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Topbar title="Settings" />
      <div className="flex flex-col gap-5 px-8 pb-8 pt-6">
        <PageHead eyebrow="ACCOUNT" title="Your Settings" />
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <Card className="px-[18px] py-4">
              <h2 className="text-h3">Admin Account</h2>
              <Row label="EMAIL" value={admin ? admin.email : '—'} />
              <Row label="ROLE" value="Workspace admin" />
            </Card>

            <Card className="px-[18px] py-4">
              <h2 className="text-h3">App Info</h2>
              <Row label="VERSION" value={pkg.version} />
              <Row label="AWS REGION" value={info ? info.region : 'ap-southeast-2'} />
              <Row label="S3 BUCKET" value={info ? info.bucket || 'not configured' : infoError ? 'unavailable' : 'Loading…'} />
              {infoError && <p className="pt-2 text-small text-wine">Could not load bucket info: {infoError}</p>}
            </Card>
          </div>

          <Card className="px-[18px] py-4">
            <form onSubmit={submit} noValidate className="flex flex-col gap-[15px]">
              <div className="flex flex-col gap-[3px]">
                <p className="eyebrow">SECURITY</p>
                <h2 className="text-h3">Change Password</h2>
              </div>
              <Input id="pw-current" label="CURRENT PASSWORD" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} error={errors.current} />
              <Input id="pw-new" label="NEW PASSWORD" type="password" autoComplete="new-password" value={form.next} onChange={set('next')} error={errors.next} />
              <Input id="pw-confirm" label="CONFIRM NEW PASSWORD" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
              {errors.form && <p role="alert" className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">{errors.form}</p>}
              <Button type="submit" disabled={busy} className="w-[200px]">{busy ? 'Saving…' : 'Update Password'}</Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}

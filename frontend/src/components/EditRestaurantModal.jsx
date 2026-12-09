import { useEffect, useState } from 'react';
import { api } from '../api';
import Button from './Button';
import Input from './Input';
import Modal, { ModalClose } from './Modal';
import { useToast } from './Toast';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Edit name / location / email of one restaurant (the REST### code never changes).
export default function EditRestaurantModal({ restaurant, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', location: '', email: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (restaurant) setForm({ name: restaurant.name, location: restaurant.location || '', email: restaurant.email || '' });
    setErrors({});
  }, [restaurant]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Restaurant name is required.';
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const saved = await api.updateRestaurant(restaurant.id, { name: form.name.trim(), location: form.location.trim(), email: form.email.trim() });
      toast({ title: 'RESTAURANT UPDATED', message: `${saved.name} · ${saved.code}` });
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!restaurant} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-[21px]">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-[5px]">
            <p className="eyebrow">{restaurant?.code}</p>
            <h2 className="text-h2">Edit Restaurant</h2>
          </div>
          <ModalClose onClick={onClose} />
        </div>
        <div className="flex flex-col gap-[15px]">
          <Input id="e-name" label="RESTAURANT NAME" value={form.name} onChange={set('name')} error={errors.name} autoFocus />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input id="e-location" label="LOCATION" value={form.location} onChange={set('location')} />
            <Input id="e-email" label="CONTACT EMAIL" type="email" value={form.email} onChange={set('email')} error={errors.email} />
          </div>
        </div>
        {errors.form && <p className="rounded-card bg-wine/[0.08] px-3 py-2 text-small text-wine">{errors.form}</p>}
        <div className="h-px bg-hairline" />
        <div className="flex items-center justify-end gap-[21px]">
          <button type="button" onClick={onClose} className="text-control font-medium text-forest hover:underline">Cancel</button>
          <Button type="submit" disabled={busy} className="w-[160px]">{busy ? 'Saving…' : 'Save Changes'}</Button>
        </div>
      </form>
    </Modal>
  );
}

import React, { useEffect, useState } from 'react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useFamilyTheme } from '../../context/FamilyThemeContext';
import { useToast } from '../../context/ToastContext';
import { memberService } from '../../services/member.service';
import { extractApiError } from '../../services/api';
import { resolveImageUrl } from '../../utils/media';

export function ProfilePage() {
  const { refreshUser } = useAuth();
  const { theme, familyLabel } = useFamilyTheme();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    bio: '',
    department: '',
    birthday: '',
    show_birthday_publicly: true,
    wedding_anniversary: '',
    show_anniversary_publicly: false,
    family_name: '',
    membership_status: '',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const p = await memberService.getMyProfile();
      setAvatarUrl(p.avatar_url || '');
      setForm({
        first_name: p.first_name || '',
        last_name: p.last_name || '',
        phone: p.phone || '',
        bio: p.bio || '',
        department: p.department || '',
        birthday: p.birthday || '',
        show_birthday_publicly: Boolean(p.show_birthday_publicly),
        wedding_anniversary: p.wedding_anniversary || '',
        show_anniversary_publicly: Boolean(p.show_anniversary_publicly),
        family_name: p.family_name || 'Unassigned',
        membership_status: p.membership_status || 'active',
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your profile.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePhoneChange = (value: string) => {
    setForm((prev) => ({ ...prev, phone: value.replace(/[^0-9]/g, '').slice(0, 11) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const values = {
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        bio: form.bio,
        department: form.department,
        birthday: form.birthday || null,
        show_birthday_publicly: form.show_birthday_publicly,
        wedding_anniversary: form.wedding_anniversary || null,
        show_anniversary_publicly: form.show_anniversary_publicly,
      };
      let body: Record<string, unknown> | FormData = values;
      if (avatarFile) {
        const fd = new FormData();
        Object.entries(values).forEach(([key, value]) => fd.append(key, value === null ? '' : String(value)));
        fd.append('avatar', avatarFile);
        body = fd;
      }
      const updated = await memberService.updateMyProfile(body as Record<string, unknown>);
      if (updated?.avatar_url) setAvatarUrl(updated.avatar_url);
      setAvatarFile(null);
      setAvatarPreview('');
      setForm((prev) => ({
        ...prev,
        phone: updated?.phone || '',
        birthday: updated?.birthday || '',
        wedding_anniversary: updated?.wedding_anniversary || '',
      }));
      window.dispatchEvent(new Event('cyf-profile-updated'));
      await refreshUser();
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const displayFamily = familyLabel || form.family_name || 'Unassigned';

  return (
    <PageTransition>
      <div className="max-w-3xl space-y-6">
        <div className="family-hero relative overflow-hidden rounded-2xl p-6 shadow-[0_24px_60px_-40px_var(--family-glow)]">
          <div
            className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full"
            style={{ backgroundColor: theme.onHeroSoft }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: theme.onHeroMuted }}>
                Member Profile
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1" style={{ color: theme.onHero }}>
                {`${form.first_name} ${form.last_name}`.trim() || displayFamily}
              </h1>
              <p className="text-sm mt-1" style={{ color: theme.onHeroMuted }}>
                {displayFamily}
                {theme.months ? ` · ${theme.months}` : ''} ·{' '}
                <span className="capitalize">{form.membership_status.replace('_', ' ')}</span>
              </p>
            </div>
            <span className="family-chip-on-hero inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold w-fit">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.onHero }} aria-hidden="true" />
              {displayFamily}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="family-panel rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#D7DCFF] bg-[#ECEEFF]">
              {avatarPreview || avatarUrl ? (
                <img src={avatarPreview || resolveImageUrl(avatarUrl)} alt="Your profile" className="h-full w-full object-cover object-top" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-bold text-[#0012D8]">
                  {(form.first_name || '?').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-[#0B102E] mb-1.5">Profile photo</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="block w-full text-sm"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file && file.size > 10 * 1024 * 1024) {
                    showToast('Photo must be 10 MB or smaller.', 'error');
                    e.target.value = '';
                    return;
                  }
                  setAvatarFile(file);
                  setAvatarPreview(file ? URL.createObjectURL(file) : '');
                }}
              />
              <p className="mt-1 text-xs text-[#526075]">JPEG, PNG, WebP or GIF, up to 10 MB. Saved with your profile.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17243A] mb-1.5">First Name</label>
              <input
                type="text"
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243A] mb-1.5">Last Name</label>
              <input
                type="text"
                required
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17243A] mb-1.5">Phone Number (Authorized Leaders Only)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={11}
                placeholder="09025968416"
                value={form.phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
              />
              <p className="mt-1 text-[11px] text-[#526075]">11 digits, e.g. 09025968416.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17243A] mb-1.5">Service Unit / Department</label>
              <input
                type="text"
                placeholder="e.g., Choir, Ushering, Media, Prayer"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17243A] mb-1.5">Short Bio</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
            />
          </div>

          <div className="pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-6" style={{ borderColor: theme.border }}>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#17243A]">Birthday</label>
              <input
                type="date"
                value={form.birthday}
                onChange={(e) => setForm({ ...form, birthday: e.target.value })}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
              />
              <label className="flex items-center gap-2 text-xs text-[#526075]">
                <input
                  type="checkbox"
                  checked={form.show_birthday_publicly}
                  onChange={(e) => setForm({ ...form, show_birthday_publicly: e.target.checked })}
                />
                Show my birthday month/day in Fellowship Celebrations
              </label>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#17243A]">Wedding Anniversary (Optional)</label>
              <input
                type="date"
                value={form.wedding_anniversary}
                onChange={(e) => setForm({ ...form, wedding_anniversary: e.target.value })}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
              />
              <label className="flex items-center gap-2 text-xs text-[#526075]">
                <input
                  type="checkbox"
                  checked={form.show_anniversary_publicly}
                  onChange={(e) => setForm({ ...form, show_anniversary_publicly: e.target.checked })}
                />
                Share anniversary in Fellowship Celebrations
              </label>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)] text-sm font-semibold hover:brightness-95 disabled:opacity-60 transition-all"
            >
              {saving ? 'Saving Changes...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}



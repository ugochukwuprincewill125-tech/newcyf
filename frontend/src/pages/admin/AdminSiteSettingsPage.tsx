import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { AdminField, AdminPageHeader, adminInputClass } from '../../components/admin/AdminUI';
import type { SiteSettings } from '../../types';

const EMPTY_SETTINGS: SiteSettings = {
  church_name: '',
  fellowship_name: '',
  tagline: '',
  service_times: '',
  venue: '',
  contact_email: '',
  contact_phone: '',
  address: '',
  facebook_url: '',
  instagram_url: '',
  youtube_url: '',
};

export function AdminSiteSettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SiteSettings>(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setSettings(await contentService.getSiteSettings());
    } catch (err) {
      setError(extractApiError(err, 'Unable to load site settings.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await contentService.updateSiteSettings(settings);
      showToast('Site settings saved.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save site settings.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Site Settings" description="Update public contact details and service information." />
      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-[#E2E5F2] bg-white p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AdminField label="Church name"><input className={adminInputClass} value={settings.church_name} onChange={(e) => setSettings((s) => ({ ...s, church_name: e.target.value }))} required /></AdminField>
          <AdminField label="Fellowship name"><input className={adminInputClass} value={settings.fellowship_name} onChange={(e) => setSettings((s) => ({ ...s, fellowship_name: e.target.value }))} /></AdminField>
        </div>
        <AdminField label="Tagline"><textarea className={adminInputClass} rows={2} value={settings.tagline} onChange={(e) => setSettings((s) => ({ ...s, tagline: e.target.value }))} /></AdminField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AdminField label="Service times"><input className={adminInputClass} value={settings.service_times} onChange={(e) => setSettings((s) => ({ ...s, service_times: e.target.value }))} /></AdminField>
          <AdminField label="Venue"><input className={adminInputClass} value={settings.venue} onChange={(e) => setSettings((s) => ({ ...s, venue: e.target.value }))} /></AdminField>
          <AdminField label="Contact email"><input type="email" className={adminInputClass} value={settings.contact_email} onChange={(e) => setSettings((s) => ({ ...s, contact_email: e.target.value }))} /></AdminField>
          <AdminField label="Contact phone"><input className={adminInputClass} value={settings.contact_phone} onChange={(e) => setSettings((s) => ({ ...s, contact_phone: e.target.value }))} /></AdminField>
        </div>
        <AdminField label="Address"><textarea className={adminInputClass} rows={2} value={settings.address} onChange={(e) => setSettings((s) => ({ ...s, address: e.target.value }))} /></AdminField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <AdminField label="Facebook URL"><input className={adminInputClass} value={settings.facebook_url} onChange={(e) => setSettings((s) => ({ ...s, facebook_url: e.target.value }))} /></AdminField>
          <AdminField label="Instagram URL"><input className={adminInputClass} value={settings.instagram_url} onChange={(e) => setSettings((s) => ({ ...s, instagram_url: e.target.value }))} /></AdminField>
          <AdminField label="YouTube URL"><input className={adminInputClass} value={settings.youtube_url} onChange={(e) => setSettings((s) => ({ ...s, youtube_url: e.target.value }))} /></AdminField>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[#0012D8] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
            <Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

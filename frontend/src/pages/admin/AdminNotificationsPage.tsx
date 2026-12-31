import React, { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { AdminField, AdminFormActions, AdminPageHeader, adminInputClass } from '../../components/admin/AdminUI';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import type { Family } from '../../types';

export function AdminNotificationsPage() {
  const { showToast } = useToast();
  const [families, setFamilies] = useState<Family[]>([]);
  const [form, setForm] = useState({
    audience: 'all',
    family_id: '',
    role: 'member',
    category: 'announcement',
    title: '',
    message: '',
    action_url: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    familyService.list().then(setFamilies).catch(() => undefined);
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        audience: form.audience,
        category: form.category,
        title: form.title,
        message: form.message,
        action_url: form.action_url,
      };
      if (form.audience === 'family') payload.family_id = Number(form.family_id);
      if (form.audience === 'role') payload.role = form.role;
      const res = await contentService.sendNotification(payload);
      showToast(`Notification sent to ${res.recipients} member${res.recipients === 1 ? '' : 's'}.`, 'success');
      setForm((current) => ({ ...current, title: '', message: '', action_url: '' }));
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <AdminPageHeader
          title="Send Notification"
          description="Broadcast an in-app notification and optional email to all members, one family, or one role."
        />

        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#E2E5F2] bg-white p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminField label="Audience">
              <select
                className={adminInputClass}
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
              >
                <option value="all">All members</option>
                <option value="family">One family</option>
                <option value="role">One role</option>
              </select>
            </AdminField>
            {form.audience === 'family' && (
              <AdminField label="Family">
                <select
                  className={adminInputClass}
                  value={form.family_id}
                  onChange={(e) => setForm({ ...form, family_id: e.target.value })}
                  required
                >
                  <option value="">Choose a family</option>
                  {families.map((family) => <option key={family.id} value={family.id}>{family.name}</option>)}
                </select>
              </AdminField>
            )}
            {form.audience === 'role' && (
              <AdminField label="Role">
                <select
                  className={adminInputClass}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {['visitor', 'member', 'family_leader', 'pastoral_leader', 'admin', 'super_admin'].map((role) => (
                    <option key={role} value={role}>{role.replace('_', ' ')}</option>
                  ))}
                </select>
              </AdminField>
            )}
            <AdminField label="Category">
              <select
                className={adminInputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="announcement">Announcement</option>
                <option value="event">Event</option>
                <option value="celebration">Celebration</option>
                <option value="game">Game</option>
              </select>
            </AdminField>
          </div>
          <AdminField label="Title">
            <input
              className={adminInputClass}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={180}
              required
            />
          </AdminField>
          <AdminField label="Message">
            <textarea
              className={adminInputClass}
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />
          </AdminField>
          <AdminField label="Link (optional)">
            <input
              className={adminInputClass}
              value={form.action_url}
              onChange={(e) => setForm({ ...form, action_url: e.target.value })}
              placeholder="/announcements"
            />
          </AdminField>
          <AdminFormActions onCancel={() => setForm((current) => ({ ...current, title: '', message: '', action_url: '' }))} busy={busy} label="Send Notification" />
        </form>

        <p className="flex items-center gap-2 text-xs text-[#475569]">
          <BellRing className="h-4 w-4" />
          Email delivery follows each member's notification preferences.
        </p>
      </div>
    </PageTransition>
  );
}

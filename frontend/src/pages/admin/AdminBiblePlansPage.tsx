import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { Modal } from '../../components/ui/Modal';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import type { BibleReadingDayItem, BibleReadingPlan } from '../../types';

const EMPTY_PLAN = { title: '', description: '', total_days: '30', is_active: true };
const EMPTY_DAY = { plan: '', day_number: '', passage: '', focus_note: '' };

export function AdminBiblePlansPage() {
  const { showToast } = useToast();
  const [plans, setPlans] = useState<BibleReadingPlan[]>([]);
  const [days, setDays] = useState<BibleReadingDayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [planModal, setPlanModal] = useState(false);
  const [dayModal, setDayModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<BibleReadingPlan | null>(null);
  const [editingDay, setEditingDay] = useState<BibleReadingDayItem | null>(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);
  const [dayForm, setDayForm] = useState(EMPTY_DAY);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [planList, dayList] = await Promise.all([contentService.listReadingPlans(), contentService.listReadingDays()]);
      setPlans(planList);
      setDays(dayList);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load reading plans.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const daysByPlan = useMemo(() => {
    const map = new Map<number, number>();
    days.forEach((day) => map.set(day.plan, (map.get(day.plan) || 0) + 1));
    return map;
  }, [days]);

  const openPlan = (plan?: BibleReadingPlan) => {
    if (plan) {
      setEditingPlan(plan);
      setPlanForm({
        title: plan.title,
        description: plan.description || '',
        total_days: String(plan.total_days),
        is_active: Boolean(plan.is_active),
      });
    } else {
      setEditingPlan(null);
      setPlanForm(EMPTY_PLAN);
    }
    setPlanModal(true);
  };

  const openDay = (day?: BibleReadingDayItem, planId?: number) => {
    if (day) {
      setEditingDay(day);
      setDayForm({
        plan: String(day.plan),
        day_number: String(day.day_number),
        passage: day.passage,
        focus_note: day.focus_note || '',
      });
    } else {
      setEditingDay(null);
      setDayForm({ ...EMPTY_DAY, plan: planId ? String(planId) : '' });
    }
    setDayModal(true);
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...planForm, total_days: Number(planForm.total_days) || 0 };
      if (editingPlan) {
        await contentService.updateReadingPlan(editingPlan.id, payload);
        showToast('Reading plan updated.', 'success');
      } else {
        await contentService.createReadingPlan(payload);
        showToast('Reading plan created.', 'success');
      }
      setPlanModal(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save reading plan.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveDay = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        plan: Number(dayForm.plan),
        day_number: Number(dayForm.day_number),
        passage: dayForm.passage,
        focus_note: dayForm.focus_note,
      };
      if (editingDay) {
        await contentService.updateReadingDay(editingDay.id, payload);
        showToast('Reading day updated.', 'success');
      } else {
        await contentService.createReadingDay(payload);
        showToast('Reading day created.', 'success');
      }
      setDayModal(false);
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to save reading day.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const removePlan = async (plan: BibleReadingPlan) => {
    if (!window.confirm(`Delete ${plan.title} and all its days?`)) return;
    try {
      await contentService.deleteReadingPlan(plan.id);
      showToast('Reading plan deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete reading plan.'), 'error');
    }
  };

  const removeDay = async (day: BibleReadingDayItem) => {
    if (!window.confirm('Delete this reading day?')) return;
    try {
      await contentService.deleteReadingDay(day.id);
      showToast('Reading day deleted.', 'success');
      await load();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete reading day.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Bible Plans"
        description="Build reading plans and their daily passages."
        action={
          <div className="flex gap-2">
            <button type="button" onClick={() => openDay()} className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F3] bg-white px-4 py-2 text-sm font-semibold">
              <Plus className="h-4 w-4" /> Add day
            </button>
            <button type="button" onClick={() => openPlan()} className="inline-flex items-center gap-2 rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F]">
              <Plus className="h-4 w-4" /> New plan
            </button>
          </div>
        }
      />

      <AdminTable columns={['Plan', 'Days', 'Active', 'Actions']} empty={plans.length ? undefined : 'No reading plans yet.'} minWidth="760px">
        {plans.map((plan) => (
          <tr key={plan.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-[#17243A]">{plan.title}</p>
              <p className="text-xs text-[#526075]">{plan.description}</p>
            </td>
            <td className="px-4 py-3 text-[#526075]">{daysByPlan.get(plan.id) || 0} / {plan.total_days}</td>
            <td className="px-4 py-3 text-[#526075]">{plan.is_active ? 'Yes' : 'No'}</td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => openPlan(plan)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                <button type="button" onClick={() => openDay(undefined, plan.id)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Plus className="h-3 w-3" /> Add day</button>
                <button type="button" onClick={() => void removePlan(plan)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#17243A]">Reading days</h2>
        <AdminTable columns={['Plan', 'Day', 'Passage', 'Focus Note', 'Actions']} empty={days.length ? undefined : 'No reading days yet.'} minWidth="900px">
          {days.map((day) => (
            <tr key={day.id}>
              <td className="px-4 py-3 text-[#526075]">{plans.find((plan) => plan.id === day.plan)?.title || `#${day.plan}`}</td>
              <td className="px-4 py-3 text-[#526075]">{day.day_number}</td>
              <td className="px-4 py-3 font-medium text-[#17243A]">{day.passage}</td>
              <td className="px-4 py-3 text-xs text-[#526075]">{day.focus_note}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => openDay(day)} className="inline-flex items-center gap-1 text-xs text-[#2456A4] hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
                  <button type="button" onClick={() => void removeDay(day)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      </section>

      <Modal open={planModal} onClose={() => setPlanModal(false)} title={editingPlan ? 'Edit reading plan' : 'New reading plan'}>
        <form onSubmit={savePlan} className="space-y-4">
          <AdminField label="Title"><input className={adminInputClass} value={planForm.title} onChange={(e) => setPlanForm((f) => ({ ...f, title: e.target.value }))} required /></AdminField>
          <AdminField label="Description"><textarea className={adminInputClass} rows={3} value={planForm.description} onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))} /></AdminField>
          <AdminField label="Total days"><input type="number" min="1" className={adminInputClass} value={planForm.total_days} onChange={(e) => setPlanForm((f) => ({ ...f, total_days: e.target.value }))} required /></AdminField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={planForm.is_active} onChange={(e) => setPlanForm((f) => ({ ...f, is_active: e.target.checked }))} /> Active</label>
          <AdminFormActions onCancel={() => setPlanModal(false)} busy={busy} />
        </form>
      </Modal>

      <Modal open={dayModal} onClose={() => setDayModal(false)} title={editingDay ? 'Edit reading day' : 'New reading day'}>
        <form onSubmit={saveDay} className="space-y-4">
          <AdminField label="Plan">
            <select className={adminInputClass} value={dayForm.plan} onChange={(e) => setDayForm((f) => ({ ...f, plan: e.target.value }))} required>
              <option value="">Choose a plan</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.title}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Day number"><input type="number" min="1" className={adminInputClass} value={dayForm.day_number} onChange={(e) => setDayForm((f) => ({ ...f, day_number: e.target.value }))} required /></AdminField>
          <AdminField label="Passage"><input className={adminInputClass} value={dayForm.passage} onChange={(e) => setDayForm((f) => ({ ...f, passage: e.target.value }))} required /></AdminField>
          <AdminField label="Focus note"><input className={adminInputClass} value={dayForm.focus_note} onChange={(e) => setDayForm((f) => ({ ...f, focus_note: e.target.value }))} /></AdminField>
          <AdminFormActions onCancel={() => setDayModal(false)} busy={busy} />
        </form>
      </Modal>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Archive, ArchiveRestore, Eye, Mail, Trash2 } from 'lucide-react';
import { AdminPageHeader, AdminTable } from '../../components/admin/AdminUI';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { ContactMessageItem } from '../../types';

export function AdminContactMessagesPage() {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'archived'>('all');
  const [selected, setSelected] = useState<ContactMessageItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await contentService.listContactMessages();
      setMessages(items);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load contact messages.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const runAction = async (id: number, action: () => Promise<unknown>, success: string) => {
    setBusyId(id);
    try {
      await action();
      showToast(success, 'success');
      setSelected(null);
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const visible = messages.filter((message) => {
    if (filter === 'unread') return !message.is_read && !message.is_archived;
    if (filter === 'archived') return Boolean(message.is_archived);
    return true;
  });

  return (
    <PageTransition>
      <div className="space-y-6">
        <AdminPageHeader
          title="Contact Inbox"
          description="Read, archive, and remove messages sent through the public contact form. Removed messages stay in the audit trail."
        />

        <div className="inline-flex rounded-lg border border-[#E3EAF3] bg-white p-1">
          {(['all', 'unread', 'archived'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${
                filter === value ? 'bg-[#123B78] text-white' : 'text-[#526075]'
              }`}
            >
              {value}
            </button>
          ))}
        </div>

        {error && <ErrorState message={error} onRetry={() => void load()} />}

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : visible.length === 0 ? (
          <EmptyState title="No Messages" description="Contact form submissions will appear here." />
        ) : (
          <AdminTable columns={['Received', 'From', 'Subject', 'Status', 'Actions']} minWidth="760px">
            {visible.map((message) => (
              <tr key={message.id}>
                <td className="px-4 py-3 text-xs text-[#526075]">
                  {new Date(message.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#17243A]">{message.name}</p>
                  <p className="text-xs text-[#526075]">{message.email}</p>
                </td>
                <td className="px-4 py-3 text-sm text-[#17243A]">{message.subject}</td>
                <td className="px-4 py-3 text-xs">
                  <span className={`rounded-full px-2 py-1 font-semibold ${
                    message.is_read ? 'bg-slate-100 text-slate-700' : 'bg-blue-50 text-blue-800'
                  }`}>
                    {message.is_read ? 'Read' : 'Unread'}
                  </span>
                  {Boolean(message.is_archived) && <span className="ml-2 text-[#526075]">Archived</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(message);
                        if (!message.is_read) void runAction(message.id, () => contentService.markContactMessageRead(message.id), 'Marked as read');
                      }}
                      className="rounded-lg border border-[#D7E3F3] p-2 text-[#123B78]"
                      aria-label="Read message"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === message.id}
                      onClick={() => void runAction(
                        message.id,
                        () => message.is_archived
                          ? contentService.unarchiveContactMessage(message.id)
                          : contentService.archiveContactMessage(message.id),
                        message.is_archived ? 'Message restored' : 'Message archived',
                      )}
                      className="rounded-lg border border-[#D7E3F3] p-2 text-[#123B78] disabled:opacity-50"
                      aria-label={message.is_archived ? 'Restore message' : 'Archive message'}
                    >
                      {message.is_archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === message.id}
                      onClick={() => {
                        if (window.confirm('Remove this message from the inbox?')) {
                          void runAction(message.id, () => contentService.deleteContactMessage(message.id), 'Message removed');
                        }
                      }}
                      className="rounded-lg border border-red-200 p-2 text-red-700 disabled:opacity-50"
                      aria-label="Remove message"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </AdminTable>
        )}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.subject || 'Message'} maxWidth="max-w-2xl">
        {selected && (
          <div className="space-y-4">
            <p className="text-xs text-[#526075]">
              <Mail className="mr-1 inline h-3.5 w-3.5" />
              {selected.name} · {selected.email} · {new Date(selected.created_at).toLocaleString()}
            </p>
            <p className="whitespace-pre-wrap text-sm text-[#17243A]">{selected.message}</p>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}

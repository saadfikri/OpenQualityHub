import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Plus, X, Trash2, Edit3 } from 'lucide-react';
import { slaApi } from '@/api/qa-services';
import type { SlaItem, CreateSlaPayload } from '@/api/qa-services';
import type { Page } from '@/types/api';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const PRIORITY_LABELS: Record<number, string> = {
  1: 'P1 - Critical',
  2: 'P2 - High',
  3: 'P3 - Medium',
  4: 'P4 - Low',
  5: 'P5 - Minimal',
};

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  if (hours % 1 === 0) return `${hours}h`;
  return `${hours}h`;
}

export function SlaPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingSla, setEditingSla] = useState<SlaItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SlaItem | null>(null);

  const params: Record<string, string> = { page: String(page), size: '20', sort: 'priorityLevel,asc' };

  const { data, isLoading } = useQuery<Page<SlaItem>>({
    queryKey: ['sla', page],
    queryFn: () => slaApi.getAll(params),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateSlaPayload) => slaApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla'] });
      setShowModal(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateSlaPayload }) => slaApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla'] });
      setEditingSla(null);
      setShowModal(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => slaApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla'] });
      setDeleteTarget(null);
      setPage(0);
    },
  });

  const slaItems = data?.content ?? [];

  function openCreate() {
    setEditingSla(null);
    setShowModal(true);
    createMutation.reset();
    updateMutation.reset();
  }

  function openEdit(item: SlaItem) {
    setEditingSla(item);
    setShowModal(true);
    createMutation.reset();
    updateMutation.reset();
  }

  function closeModal() {
    setShowModal(false);
    setEditingSla(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: CreateSlaPayload = {
      name: fd.get('name') as string,
      description: (fd.get('description') as string) || undefined,
      priorityLevel: Number(fd.get('priorityLevel')),
      responseTimeHours: Number(fd.get('responseTimeHours')),
      resolutionTimeHours: Number(fd.get('resolutionTimeHours')),
      businessHoursOnly: fd.get('businessHoursOnly') === 'on',
    };
    if (editingSla) {
      updateMutation.mutate({ id: editingSla.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">Loading SLA configurations...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <Shield className="h-7 w-7 text-[var(--oqh-blue)]" />
            SLA Management
          </h1>
          <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">
            Define and track service level agreements
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> New SLA
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)] transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
        <table className="min-w-full divide-y divide-[var(--oqh-border)]">
          <thead className="bg-[#F7F9FC]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Priority Level</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Response Time</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Resolution Time</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Business Hours Only</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[var(--oqh-border)]">
            {slaItems.map((item) => (
              <tr key={item.id} className="hover:bg-[#F7F9FC] transition-colors">
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-[var(--oqh-text)]">{item.name}</div>
                  {item.description && <div className="text-xs text-[var(--oqh-text-muted)]">{item.description}</div>}
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text)]">
                  <Badge variant={item.priorityLevel <= 2 ? 'danger' : item.priorityLevel === 3 ? 'warning' : 'default'}>
                    P{item.priorityLevel}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{formatHours(item.responseTimeHours)}</td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{formatHours(item.resolutionTimeHours)}</td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{item.businessHoursOnly ? 'Yes' : 'No'}</td>
                <td className="px-6 py-4">
                  <Badge variant={item.active ? 'success' : 'default'}>{item.active ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(item)}
                      className="p-1.5 text-[var(--oqh-text-muted)] hover:text-[var(--oqh-blue)] rounded-md hover:bg-[#F7F9FC] transition-colors"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 text-[var(--oqh-text-muted)] hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {slaItems.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-[var(--oqh-text-muted)]">
                  No SLA configurations found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--oqh-text-muted)]">Page {data.number + 1} of {data.totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={data.first} className="px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Previous</button>
            <button onClick={() => setPage((p) => p + 1)} disabled={data.last} className="px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Next</button>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-[var(--oqh-border)]">
              <h2 className="text-lg font-semibold text-[var(--oqh-text)]">
                {editingSla ? 'Edit SLA' : 'New SLA'}
              </h2>
              <button onClick={closeModal} className="p-1 hover:bg-[#F7F9FC] rounded-md">
                <X className="h-5 w-5 text-[var(--oqh-text-muted)]" />
              </button>
            </div>
            <form key={editingSla?.id ?? 'new'} onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Name *</label>
                <input name="name" required defaultValue={editingSla?.name ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Description</label>
                <textarea name="description" rows={3} defaultValue={editingSla?.description ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Priority Level *</label>
                <select name="priorityLevel" required defaultValue={editingSla?.priorityLevel ?? 3} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]">
                  {[1, 2, 3, 4, 5].map((p) => (
                    <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Response Time (hours) *</label>
                  <input name="responseTimeHours" type="number" min="0" step="1" required defaultValue={editingSla?.responseTimeHours ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Resolution Time (hours) *</label>
                  <input name="resolutionTimeHours" type="number" min="0" step="1" required defaultValue={editingSla?.resolutionTimeHours ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input name="businessHoursOnly" type="checkbox" defaultChecked={editingSla?.businessHoursOnly ?? false} className="h-4 w-4 rounded border-[var(--oqh-border)] text-[var(--oqh-blue)] focus:ring-[var(--oqh-blue)]" />
                <label className="text-sm font-medium text-[var(--oqh-text)]">Business hours only</label>
              </div>
              {(createMutation.isError || updateMutation.isError) && (
                <p className="text-sm text-red-600">An error occurred. Please try again.</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors">Cancel</button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingSla ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4">
            <div className="p-5">
              <h2 className="text-lg font-semibold text-[var(--oqh-text)]">Delete SLA</h2>
              <p className="mt-2 text-sm text-[var(--oqh-text-muted)]">
                Are you sure you want to delete <span className="font-medium text-[var(--oqh-text)]">{deleteTarget.name}</span>? This action cannot be undone.
              </p>
              {deleteMutation.isError && (
                <p className="mt-2 text-sm text-red-600">Failed to delete. Please try again.</p>
              )}
              <div className="flex justify-end gap-2 mt-5">
                <button type="button" onClick={() => { setDeleteTarget(null); deleteMutation.reset(); }} className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors">Cancel</button>
                <Button variant="danger" onClick={() => deleteMutation.mutate(deleteTarget.id)} disabled={deleteMutation.isPending}>
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

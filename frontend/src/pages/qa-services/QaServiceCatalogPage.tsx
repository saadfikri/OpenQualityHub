import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Plus, X, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import api from '@/api/client';
import type { Page } from '@/types/api';

interface QaServiceItem {
  id: string;
  name: string;
  description: string | null;
  category: string;
  estimatedHours: number | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CreateQaServicePayload {
  name: string;
  description?: string;
  category: string;
  estimatedHours?: number;
}

const qaServiceCatalogApi = {
  getAll: (params?: Record<string, string>) =>
    api.get<Page<QaServiceItem>>('/qa-services', { params }).then((r) => r.data),
  create: (data: CreateQaServicePayload) =>
    api.post<QaServiceItem>('/qa-services', data).then((r) => r.data),
  update: (id: string, data: CreateQaServicePayload) =>
    api.put<QaServiceItem>(`/qa-services/${id}`, data).then((r) => r.data),
  delete: (id: string) =>
    api.delete(`/qa-services/${id}`),
};

const CATEGORIES = ['TESTING', 'AUTOMATION', 'PERFORMANCE', 'SECURITY', 'ACCESSIBILITY', 'CONSULTING', 'OTHER'];

function categoryVariant(cat: string): 'info' | 'success' | 'warning' | 'danger' | 'default' {
  switch (cat) {
    case 'TESTING': return 'info';
    case 'AUTOMATION': return 'success';
    case 'PERFORMANCE': return 'warning';
    case 'SECURITY': return 'danger';
    default: return 'default';
  }
}

export function QaServiceCatalogPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<QaServiceItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<Page<QaServiceItem>>({
    queryKey: ['qa-services', page, categoryFilter],
    queryFn: () => qaServiceCatalogApi.getAll({
      page: String(page),
      size: '20',
      ...(categoryFilter ? { category: categoryFilter } : {}),
    }),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateQaServicePayload) => qaServiceCatalogApi.create(payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['qa-services'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateQaServicePayload }) => qaServiceCatalogApi.update(id, payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['qa-services'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => qaServiceCatalogApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['qa-services'] }); setDeleteId(null); setPage(0); },
  });

  function openCreate() {
    setEditing(null);
    createMutation.reset();
    updateMutation.reset();
    setShowModal(true);
  }

  function openEdit(item: QaServiceItem) {
    setEditing(item);
    createMutation.reset();
    updateMutation.reset();
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditing(null);
  }

  const services = data?.content ?? [];
  const mutation = editing ? updateMutation : createMutation;

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">Loading service catalog...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <BookOpen className="h-7 w-7 text-[var(--oqh-blue)]" />
            QA Service Catalog
          </h1>
          <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">
            Define and manage QA service offerings for your organization.
          </p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> New Service</Button>
      </div>

      {/* Category filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => { setCategoryFilter(''); setPage(0); }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${!categoryFilter ? 'bg-[var(--oqh-active-bg)] text-[var(--oqh-blue)]' : 'bg-[#F7F9FC] text-[var(--oqh-text-muted)]'}`}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => { setCategoryFilter(cat === categoryFilter ? '' : cat); setPage(0); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${categoryFilter === cat ? 'bg-[var(--oqh-active-bg)] text-[var(--oqh-blue)]' : 'bg-[#F7F9FC] text-[var(--oqh-text-muted)]'}`}
          >
            {cat.replaceAll('_', ' ')}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)]">
        <table className="min-w-full divide-y divide-[var(--oqh-border)]">
          <thead className="bg-[#F7F9FC]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Service Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Est. Hours</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[var(--oqh-border)]">
            {services.map((s) => (
              <tr key={s.id} className="hover:bg-[#F7F9FC] transition-colors">
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-[var(--oqh-text)]">{s.name}</div>
                  {s.description && <div className="text-xs text-[var(--oqh-text-muted)] mt-0.5 line-clamp-1">{s.description}</div>}
                </td>
                <td className="px-6 py-4">
                  <Badge variant={categoryVariant(s.category)}>{s.category.replaceAll('_', ' ')}</Badge>
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">
                  {s.estimatedHours != null ? `${s.estimatedHours}h` : '-'}
                </td>
                <td className="px-6 py-4">
                  <Badge variant={s.active ? 'success' : 'default'}>{s.active ? 'Active' : 'Inactive'}</Badge>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(s)} className="p-1.5 rounded-md hover:bg-[#F7F9FC] text-[var(--oqh-text-muted)] hover:text-[var(--oqh-text)] transition-colors" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(s.id)} className="p-1.5 rounded-md hover:bg-red-50 text-[var(--oqh-text-muted)] hover:text-red-600 transition-colors" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-[var(--oqh-text-muted)]">
                  No QA services found.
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-5 border-b border-[var(--oqh-border)]">
              <h2 className="text-lg font-semibold text-[var(--oqh-text)]">{editing ? 'Edit Service' : 'New Service'}</h2>
              <button onClick={closeModal} className="p-1 hover:bg-[#F7F9FC] rounded-md"><X className="h-5 w-5 text-[var(--oqh-text-muted)]" /></button>
            </div>
            <form
              key={editing?.id ?? 'new'}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const payload: CreateQaServicePayload = {
                  name: fd.get('name') as string,
                  category: fd.get('category') as string,
                  description: (fd.get('description') as string) || undefined,
                  estimatedHours: fd.get('estimatedHours') ? Number(fd.get('estimatedHours')) : undefined,
                };
                if (editing) {
                  updateMutation.mutate({ id: editing.id, payload });
                } else {
                  createMutation.mutate(payload);
                }
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Name *</label>
                <input name="name" required defaultValue={editing?.name ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Category *</label>
                <select name="category" required defaultValue={editing?.category ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]">
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c.replaceAll('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Description</label>
                <textarea name="description" rows={2} defaultValue={editing?.description ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Estimated Hours</label>
                <input name="estimatedHours" type="number" min="0" step="0.5" defaultValue={editing?.estimatedHours ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              {mutation.isError && (
                <div className="text-sm text-red-600">Failed to save service. Please try again.</div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors">Cancel</button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Saving...' : editing ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-5">
            <h3 className="text-lg font-semibold text-[var(--oqh-text)] mb-2">Delete Service</h3>
            <p className="text-sm text-[var(--oqh-text-muted)] mb-4">Are you sure you want to delete this QA service? This action cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors">Cancel</button>
              <button
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bug, Plus, X, Trash2, Edit3 } from 'lucide-react';
import { defectsApi } from '@/api/defects';
import type { DefectItem, CreateDefectPayload, UpdateDefectPayload } from '@/api/defects';
import type { Page, Project } from '@/types/api';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import api from '@/api/client';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'] as const;

const SEVERITY_VARIANT: Record<string, 'danger' | 'warning' | 'info' | 'default'> = {
  CRITICAL: 'danger',
  HIGH: 'warning',
  MEDIUM: 'info',
  LOW: 'default',
};

const STATUS_VARIANT: Record<string, 'danger' | 'success' | 'info' | 'warning' | 'default'> = {
  OPEN: 'danger',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  CLOSED: 'default',
  REOPENED: 'warning',
};

export function DefectsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingDefect, setEditingDefect] = useState<DefectItem | null>(null);

  const params: Record<string, string> = { page: String(page), size: '20', sort: 'createdAt,desc' };
  if (severityFilter) params.severity = severityFilter;
  if (statusFilter) params.status = statusFilter;

  const { data, isLoading } = useQuery<Page<DefectItem>>({
    queryKey: ['defects', page, severityFilter, statusFilter],
    queryFn: () => defectsApi.getAll(params),
  });

  const { data: projects } = useQuery<Page<Project>>({
    queryKey: ['projects-list'],
    queryFn: () => api.get<Page<Project>>('/projects', { params: { size: '100' } }).then((r) => r.data),
    enabled: showModal,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateDefectPayload) => defectsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['defects'] });
      setShowModal(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateDefectPayload }) => defectsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['defects'] });
      setEditingDefect(null);
      setShowModal(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => defectsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['defects'] }),
  });

  const defects = data?.content ?? [];

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (editingDefect) {
      updateMutation.mutate({
        id: editingDefect.id,
        data: {
          title: fd.get('title') as string,
          description: (fd.get('description') as string) || undefined,
          severity: fd.get('severity') as string,
          status: fd.get('status') as string,
          priority: Number(fd.get('priority')),
          component: (fd.get('component') as string) || undefined,
          resolution: (fd.get('resolution') as string) || undefined,
        },
      });
    } else {
      createMutation.mutate({
        title: fd.get('title') as string,
        description: (fd.get('description') as string) || undefined,
        severity: fd.get('severity') as string,
        priority: Number(fd.get('priority')),
        projectId: fd.get('projectId') as string,
        component: (fd.get('component') as string) || undefined,
      });
    }
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">Loading defects...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <Bug className="h-7 w-7 text-[var(--oqh-blue)]" />
            Defects
          </h1>
          <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">
            Track and manage defects across projects.
          </p>
        </div>
        <Button onClick={() => { setEditingDefect(null); setShowModal(true); createMutation.reset(); updateMutation.reset(); }}>
          <Plus className="h-4 w-4" /> New Defect
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <select
          value={severityFilter}
          onChange={(e) => { setSeverityFilter(e.target.value); setPage(0); }}
          className="text-sm border border-[var(--oqh-border)] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
        >
          <option value="">All Severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          className="text-sm border border-[var(--oqh-border)] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)] transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
        <table className="min-w-full divide-y divide-[var(--oqh-border)]">
          <thead className="bg-[#F7F9FC]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Title</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Project</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Severity</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Priority</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Assigned</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Created</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[var(--oqh-border)]">
            {defects.map((d) => (
              <tr key={d.id} className="hover:bg-[#F7F9FC] transition-colors cursor-pointer" onClick={() => navigate(`/defects/${d.id}`)}>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-[var(--oqh-text)]">{d.title}</div>
                  {d.component && <div className="text-xs text-[var(--oqh-text-muted)]">{d.component}</div>}
                </td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{d.projectName}</td>
                <td className="px-6 py-4"><Badge variant={SEVERITY_VARIANT[d.severity] ?? 'default'}>{d.severity}</Badge></td>
                <td className="px-6 py-4"><Badge variant={STATUS_VARIANT[d.status] ?? 'default'}>{d.status.replaceAll('_', ' ')}</Badge></td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">P{d.priority}</td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)]">{d.assignedToName ?? '-'}</td>
                <td className="px-6 py-4 text-sm text-[var(--oqh-text-muted)] whitespace-nowrap">{new Date(d.createdAt).toLocaleDateString()}</td>
                <td className="px-6 py-4">
                  <div className="flex gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingDefect(d); setShowModal(true); createMutation.reset(); updateMutation.reset(); }}
                      className="p-1.5 text-[var(--oqh-text-muted)] hover:text-[var(--oqh-blue)] rounded-md hover:bg-[#F7F9FC] transition-colors"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); if (confirm('Delete this defect?')) deleteMutation.mutate(d.id); }}
                      className="p-1.5 text-[var(--oqh-text-muted)] hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {defects.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-[var(--oqh-text-muted)]">
                  No defects found.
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
                {editingDefect ? 'Edit Defect' : 'New Defect'}
              </h2>
              <button onClick={() => { setShowModal(false); setEditingDefect(null); }} className="p-1 hover:bg-[#F7F9FC] rounded-md">
                <X className="h-5 w-5 text-[var(--oqh-text-muted)]" />
              </button>
            </div>
            <form key={editingDefect?.id ?? 'new'} onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Title *</label>
                <input name="title" required defaultValue={editingDefect?.title ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Description</label>
                <textarea name="description" rows={3} defaultValue={editingDefect?.description ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              {!editingDefect && (
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Project *</label>
                  <select name="projectId" required className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]">
                    <option value="">Select project</option>
                    {(projects?.content ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Severity *</label>
                  <select name="severity" required defaultValue={editingDefect?.severity ?? 'MEDIUM'} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]">
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Priority</label>
                  <select name="priority" defaultValue={editingDefect?.priority ?? 3} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]">
                    {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>P{p}</option>)}
                  </select>
                </div>
              </div>
              {editingDefect && (
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Status</label>
                  <select name="status" defaultValue={editingDefect.status} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]">
                    {STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Component</label>
                <input name="component" defaultValue={editingDefect?.component ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
              </div>
              {editingDefect && (
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Resolution</label>
                  <textarea name="resolution" rows={2} defaultValue={editingDefect?.resolution ?? ''} className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]" />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => { setShowModal(false); setEditingDefect(null); }} className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors">Cancel</button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingDefect ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

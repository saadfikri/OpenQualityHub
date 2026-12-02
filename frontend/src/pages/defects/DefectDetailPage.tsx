import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit3, Trash2, X, ExternalLink, Calendar, User, Layers, FolderOpen, Tag, Clock } from 'lucide-react';
import { defectsApi } from '@/api/defects';
import type { DefectItem, UpdateDefectPayload } from '@/api/defects';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'DEFERRED'] as const;

const SEVERITY_VARIANT: Record<string, 'danger' | 'warning' | 'info' | 'default'> = {
  CRITICAL: 'danger',
  HIGH: 'warning',
  MEDIUM: 'info',
  LOW: 'default',
};

const STATUS_VARIANT: Record<string, 'danger' | 'warning' | 'success' | 'default' | 'info'> = {
  OPEN: 'danger',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
  CLOSED: 'default',
  REOPENED: 'danger',
  DEFERRED: 'info',
};

export function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { data: defect, isLoading } = useQuery<DefectItem>({
    queryKey: ['defect', id],
    queryFn: () => defectsApi.getById(id!),
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateDefectPayload) => defectsApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['defect', id] });
      queryClient.invalidateQueries({ queryKey: ['defects'] });
      setShowEditModal(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => defectsApi.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['defects'] });
      navigate('/defects');
    },
  });

  function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    updateMutation.mutate({
      title: fd.get('title') as string,
      description: (fd.get('description') as string) || undefined,
      severity: fd.get('severity') as string,
      status: fd.get('status') as string,
      priority: Number(fd.get('priority')),
      component: (fd.get('component') as string) || undefined,
      resolution: (fd.get('resolution') as string) || undefined,
      externalId: (fd.get('externalId') as string) || undefined,
      externalUrl: (fd.get('externalUrl') as string) || undefined,
    });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">
        Loading defect...
      </div>
    );
  }

  if (!defect) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/defects')}>
          <ArrowLeft className="h-4 w-4" />
          Back to Defects
        </Button>
        <div className="text-center py-12 text-[var(--oqh-text-muted)]">Defect not found.</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" onClick={() => navigate('/defects')}>
        <ArrowLeft className="h-4 w-4" />
        Back to Defects
      </Button>

      {/* Header */}
      <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-[var(--oqh-text)]">{defect.title}</h1>
            <div className="flex items-center gap-3 mt-2">
              <Badge variant={SEVERITY_VARIANT[defect.severity] ?? 'default'}>{defect.severity}</Badge>
              <Badge variant={STATUS_VARIANT[defect.status] ?? 'default'}>{defect.status.replaceAll('_', ' ')}</Badge>
              <span className="text-sm font-medium text-[var(--oqh-text-muted)]">P{defect.priority}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => { updateMutation.reset(); setShowEditModal(true); }}
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description card */}
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
            <h2 className="text-sm font-semibold text-[var(--oqh-text)] mb-3">Description</h2>
            {defect.description ? (
              <p className="text-sm text-[var(--oqh-text)] whitespace-pre-wrap leading-relaxed">
                {defect.description}
              </p>
            ) : (
              <p className="text-sm text-[var(--oqh-text-muted)] italic">No description provided.</p>
            )}
          </div>

          {/* Resolution card (if resolved) */}
          {defect.resolution && (
            <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
              <h2 className="text-sm font-semibold text-[var(--oqh-text)] mb-3">Resolution</h2>
              <p className="text-sm text-[var(--oqh-text)] whitespace-pre-wrap leading-relaxed bg-[#F7F9FC] rounded-lg p-3">
                {defect.resolution}
              </p>
              {defect.resolvedAt && (
                <p className="text-xs text-[var(--oqh-text-muted)] mt-2">
                  Resolved on {new Date(defect.resolvedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}

          {/* External links (if externalUrl) */}
          {defect.externalUrl && (
            <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
              <h2 className="text-sm font-semibold text-[var(--oqh-text)] mb-3">External Link</h2>
              <a
                href={defect.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-[var(--oqh-blue)] hover:underline"
              >
                <ExternalLink className="h-4 w-4" />
                {defect.externalId ? `${defect.externalId} — ${defect.externalUrl}` : defect.externalUrl}
              </a>
            </div>
          )}
        </div>

        {/* Right column (1/3) */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] p-5">
            <h2 className="text-sm font-semibold text-[var(--oqh-text)] mb-4">Details</h2>
            <dl className="space-y-4">
              <DetailRow icon={FolderOpen} label="Project" value={defect.projectName} />
              <DetailRow icon={Tag} label="Release" value={defect.releaseName ?? '-'} />
              <DetailRow icon={User} label="Assigned To" value={defect.assignedToName ?? 'Unassigned'} />
              <DetailRow icon={User} label="Reported By" value={defect.reportedByName ?? '-'} />
              <DetailRow icon={Layers} label="Component" value={defect.component ?? '-'} />
              <DetailRow icon={Calendar} label="Created" value={new Date(defect.createdAt).toLocaleString()} />
              <DetailRow icon={Clock} label="Updated" value={new Date(defect.updatedAt).toLocaleString()} />
            </dl>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-[var(--oqh-border)]">
              <h2 className="text-lg font-semibold text-[var(--oqh-text)]">Edit Defect</h2>
              <button onClick={() => setShowEditModal(false)} className="p-1 hover:bg-[#F7F9FC] rounded-md">
                <X className="h-5 w-5 text-[var(--oqh-text-muted)]" />
              </button>
            </div>
            <form key={defect.id} onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Title *</label>
                <input
                  name="title"
                  required
                  defaultValue={defect.title}
                  className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Description</label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={defect.description ?? ''}
                  className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Severity *</label>
                  <select
                    name="severity"
                    required
                    defaultValue={defect.severity}
                    className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Priority</label>
                  <select
                    name="priority"
                    defaultValue={defect.priority}
                    className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                  >
                    {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>P{p}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Status</label>
                <select
                  name="status"
                  defaultValue={defect.status}
                  className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Component</label>
                <input
                  name="component"
                  defaultValue={defect.component ?? ''}
                  className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">Resolution</label>
                <textarea
                  name="resolution"
                  rows={2}
                  defaultValue={defect.resolution ?? ''}
                  className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">External ID</label>
                  <input
                    name="externalId"
                    defaultValue={defect.externalId ?? ''}
                    className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--oqh-text)] mb-1">External URL</label>
                  <input
                    name="externalUrl"
                    defaultValue={defect.externalUrl ?? ''}
                    className="w-full border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)]"
                  />
                </div>
              </div>
              {updateMutation.isError && (
                <p className="text-sm text-red-600">Failed to update defect. Please try again.</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors"
                >
                  Cancel
                </button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? 'Updating...' : 'Update'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4">
            <div className="p-5">
              <h2 className="text-lg font-semibold text-[var(--oqh-text)]">Delete Defect</h2>
              <p className="mt-2 text-sm text-[var(--oqh-text-muted)]">
                Are you sure you want to delete <span className="font-medium text-[var(--oqh-text)]">{defect.title}</span>? This action cannot be undone.
              </p>
              {deleteMutation.isError && (
                <p className="mt-2 text-sm text-red-600">Failed to delete defect. Please try again.</p>
              )}
            </div>
            <div className="flex justify-end gap-2 p-5 border-t border-[var(--oqh-border)]">
              <button
                type="button"
                onClick={() => { setShowDeleteDialog(false); deleteMutation.reset(); }}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] transition-colors"
              >
                Cancel
              </button>
              <Button
                variant="danger"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="h-4 w-4 text-[var(--oqh-text-muted)] mt-0.5 shrink-0" />
      <div className="min-w-0">
        <dt className="text-xs text-[var(--oqh-text-muted)]">{label}</dt>
        <dd className="text-sm font-medium text-[var(--oqh-text)] truncate">{value}</dd>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Power, PowerOff } from 'lucide-react';
import { usersApi } from '@/api/users';
import type { RoleItem } from '@/api/users';
import { Badge } from '@/components/ui/Badge';
import type { Page, UserProfile } from '@/types/api';

export function UsersPage() {
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<Page<UserProfile>>({
    queryKey: ['users', page],
    queryFn: () => usersApi.getAll({ page: String(page), size: '20', sort: 'createdAt,desc' }),
  });

  const { data: roles } = useQuery<RoleItem[]>({
    queryKey: ['roles'],
    queryFn: usersApi.getRoles,
  });

  const roleMap = new Map((roles ?? []).map((r) => [r.name, r.id]));

  const roleMutation = useMutation({
    mutationFn: ({ id, roleId }: { id: string; roleId: string }) =>
      usersApi.assignRole(id, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      active ? usersApi.deactivate(id) : usersApi.activate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--oqh-text-muted)]">
        Loading users...
      </div>
    );
  }

  const users = data?.content ?? [];
  const roleNames = (roles ?? []).map((r) => r.name);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--oqh-text)] flex items-center gap-2">
            <Users className="h-7 w-7 text-[var(--oqh-blue)]" />
            User Management
          </h1>
          <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">
            Manage users, assign roles, and control access.
          </p>
        </div>
        <div className="text-sm text-[var(--oqh-text-muted)]">
          {data?.totalElements ?? 0} users total
        </div>
      </div>

      {/* Table */}
      <div className="bg-white shadow-[var(--oqh-shadow)] border border-[var(--oqh-border)] rounded-xl overflow-hidden transition-all duration-200 hover:shadow-[0_4px_18px_rgba(14,43,73,.08)] hover:border-[var(--oqh-blue)]/30 hover:-translate-y-0.5">
        <table className="min-w-full divide-y divide-[var(--oqh-border)]">
          <thead className="bg-[#F7F9FC]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                Last Login
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[var(--oqh-border)]">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-[#F7F9FC] transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-[var(--oqh-text)]">
                    {user.displayName || `${user.firstName} ${user.lastName}`}
                  </div>
                  <div className="text-xs text-[var(--oqh-text-muted)]">
                    {user.firstName} {user.lastName}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[var(--oqh-text-muted)]">
                  {user.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <select
                    value={user.roleName || ''}
                    disabled={!roles || roles.length === 0}
                    onChange={(e) => {
                      const roleName = e.target.value;
                      if (roleName && roleName !== user.roleName) {
                        const roleId = roleMap.get(roleName);
                        if (roleId) {
                          roleMutation.mutate({ id: user.id, roleId });
                        }
                      }
                    }}
                    className="text-sm border border-[var(--oqh-border)] rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--oqh-blue)] disabled:opacity-50"
                  >
                    {roleNames.map((role) => (
                      <option key={role} value={role}>
                        {role.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge variant={user.active ? 'success' : 'danger'}>
                    {user.active ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-[var(--oqh-text-muted)]">
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleDateString()
                    : 'Never'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() =>
                      toggleActiveMutation.mutate({
                        id: user.id,
                        active: user.active,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      user.active
                        ? 'text-red-700 bg-red-50 hover:bg-red-100'
                        : 'text-green-700 bg-green-50 hover:bg-green-100'
                    }`}
                    title={user.active ? 'Deactivate user' : 'Activate user'}
                  >
                    {user.active ? (
                      <>
                        <PowerOff className="h-3.5 w-3.5" />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <Power className="h-3.5 w-3.5" />
                        Activate
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-[var(--oqh-text-muted)]">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--oqh-text-muted)]">
            Page {data.number + 1} of {data.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={data.first}
              className="px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={data.last}
              className="px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--oqh-border)] text-[var(--oqh-text)] hover:bg-[#F7F9FC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

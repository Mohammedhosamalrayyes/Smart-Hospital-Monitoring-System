import { useEffect, useMemo, useState } from 'react'
import type { AccountStatus, AuthRole, UserProfile } from '../auth/authTypes'
import { getRoleLabel } from '../auth/authTypes'
import { normalizeServiceError } from '../services/serviceErrors'
import {
  changeManagedUserRole,
  createManagedUser,
  listManagedUsers,
  setManagedUserStatus,
  updateManagedUserProfile,
  type UserListFilters,
} from '../services/users'

type DialogState =
  | { type: 'create' }
  | { type: 'edit'; user: UserProfile }
  | { type: 'role'; user: UserProfile; role: AuthRole }
  | { type: 'status'; user: UserProfile; status: AccountStatus }
  | { type: 'details'; user: UserProfile }
  | null

const pageSize = 5

const initialFilters: UserListFilters = {
  search: '',
  role: 'all',
  status: 'all',
  page: 1,
  pageSize,
}

function formatDate(value: unknown) {
  if (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    typeof value.seconds === 'number'
  ) {
    return new Date(value.seconds * 1000).toLocaleDateString()
  }

  return 'Local'
}

function statusLabel(status: AccountStatus) {
  return status === 'active' ? 'Active' : 'Inactive'
}

function UserDialog({
  dialog,
  onClose,
  onSaved,
}: {
  dialog: DialogState
  onClose: () => void
  onSaved: () => void
}) {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AuthRole>('doctor')
  const [temporaryPassword, setTemporaryPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setError(null)
    setIsSubmitting(false)

    if (dialog?.type === 'edit') {
      setDisplayName(dialog.user.displayName)
    } else if (dialog?.type === 'role') {
      setRole(dialog.role)
    } else if (dialog?.type === 'create') {
      setDisplayName('')
      setEmail('')
      setRole('doctor')
      setTemporaryPassword('')
      setConfirmPassword('')
    }
  }, [dialog])

  if (!dialog) {
    return null
  }

  async function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (temporaryPassword !== confirmPassword) {
      setError('Temporary passwords must match.')
      return
    }

    setIsSubmitting(true)
    try {
      await createManagedUser({
        displayName,
        email,
        role,
        temporaryPassword,
      })
      setTemporaryPassword('')
      setConfirmPassword('')
      onSaved()
      onClose()
    } catch (caughtError) {
      setError(normalizeServiceError(caughtError, 'Unable to create the user.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function submitEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const currentDialog = dialog
    if (currentDialog?.type !== 'edit') {
      return
    }

    setIsSubmitting(true)
    try {
      await updateManagedUserProfile({
        uid: currentDialog.user.uid,
        displayName,
      })
      onSaved()
      onClose()
    } catch (caughtError) {
      setError(
        normalizeServiceError(
          caughtError,
          'Unable to update the user profile.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function confirmRole() {
    const currentDialog = dialog
    if (currentDialog?.type !== 'role') {
      return
    }

    setIsSubmitting(true)
    try {
      await changeManagedUserRole({ uid: currentDialog.user.uid, role })
      onSaved()
      onClose()
    } catch (caughtError) {
      setError(
        normalizeServiceError(caughtError, 'Unable to change the user role.'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function confirmStatus() {
    const currentDialog = dialog
    if (currentDialog?.type !== 'status') {
      return
    }

    setIsSubmitting(true)
    try {
      await setManagedUserStatus({
        uid: currentDialog.user.uid,
        status: currentDialog.status,
      })
      onSaved()
      onClose()
    } catch (caughtError) {
      setError(
        normalizeServiceError(caughtError, 'Unable to update the user status.'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const title = {
    create: 'Add User',
    edit: 'Edit Profile',
    role: 'Confirm Role Change',
    status:
      dialog.type === 'status' && dialog.status === 'inactive'
        ? 'Confirm Deactivation'
        : 'Confirm Reactivation',
    details: 'User Details',
  }[dialog.type]

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-dialog-title"
      >
        <h2 id="user-dialog-title">{title}</h2>
        {error ? (
          <div className="error-summary" role="alert">
            {error}
          </div>
        ) : null}

        {dialog.type === 'create' ? (
          <form
            className="form-grid"
            onSubmit={(event) => void submitCreate(event)}
          >
            <label htmlFor="create-name">Display name</label>
            <input
              id="create-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
            <label htmlFor="create-email">Email</label>
            <input
              id="create-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <label htmlFor="create-role">Role</label>
            <select
              id="create-role"
              value={role}
              onChange={(event) => setRole(event.target.value as AuthRole)}
            >
              <option value="admin">Administrator</option>
              <option value="doctor">Doctor</option>
              <option value="nurse">Nurse</option>
            </select>
            <label htmlFor="create-password">Temporary password</label>
            <input
              id="create-password"
              type="password"
              value={temporaryPassword}
              onChange={(event) => setTemporaryPassword(event.target.value)}
              required
            />
            <label htmlFor="confirm-password">Confirm temporary password</label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="submit"
                disabled={isSubmitting}
              >
                Create user
              </button>
            </div>
          </form>
        ) : null}

        {dialog.type === 'edit' ? (
          <form
            className="form-grid"
            onSubmit={(event) => void submitEdit(event)}
          >
            <label htmlFor="edit-name">Display name</label>
            <input
              id="edit-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="submit"
                disabled={isSubmitting}
              >
                Save profile
              </button>
            </div>
          </form>
        ) : null}

        {dialog.type === 'role' ? (
          <div className="dialog-copy">
            <p>
              Change {dialog.user.displayName} to {getRoleLabel(role)}. This
              updates Firebase custom claims and the Firestore profile mirror.
            </p>
            <select
              aria-label="New role"
              value={role}
              onChange={(event) => setRole(event.target.value as AuthRole)}
            >
              <option value="admin">Administrator</option>
              <option value="doctor">Doctor</option>
              <option value="nurse">Nurse</option>
            </select>
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => void confirmRole()}
                disabled={isSubmitting}
              >
                Confirm role change
              </button>
            </div>
          </div>
        ) : null}

        {dialog.type === 'status' ? (
          <div className="dialog-copy">
            <p>
              {dialog.status === 'inactive'
                ? 'Deactivate this account. The user will no longer be able to access protected system areas.'
                : 'Reactivate this account. The user will regain access according to their role.'}
            </p>
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => void confirmStatus()}
                disabled={isSubmitting}
              >
                Confirm{' '}
                {dialog.status === 'active' ? 'reactivation' : 'deactivation'}
              </button>
            </div>
          </div>
        ) : null}

        {dialog.type === 'details' ? (
          <div className="details-list">
            <p>
              <strong>Name:</strong> {dialog.user.displayName}
            </p>
            <p>
              <strong>Email:</strong> {dialog.user.email}
            </p>
            <p>
              <strong>Role:</strong> {getRoleLabel(dialog.user.role)}
            </p>
            <p>
              <strong>Status:</strong> {statusLabel(dialog.user.status)}
            </p>
            <div className="dialog-actions">
              <button
                type="button"
                className="primary-button"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}

export function UserManagementPage() {
  const [filters, setFilters] = useState<UserListFilters>(initialFilters)
  const [users, setUsers] = useState<UserProfile[]>([])
  const [total, setTotal] = useState(0)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogState>(null)

  const pageCount = useMemo(
    () => Math.max(1, Math.ceil(total / filters.pageSize)),
    [filters.pageSize, total],
  )

  async function loadUsers(nextFilters = filters) {
    setIsLoading(true)
    setError(null)
    try {
      const result = await listManagedUsers(nextFilters)
      setUsers(result.users)
      setTotal(result.total)
      setHasNextPage(result.hasNextPage)
    } catch (caughtError) {
      setError(normalizeServiceError(caughtError, 'Unable to load users.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadUsers(filters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters])

  function updateFilters(next: Partial<UserListFilters>) {
    setFilters((current) => ({
      ...current,
      ...next,
      page: next.page ?? 1,
    }))
  }

  return (
    <section
      className="page-panel wide-panel users-page"
      aria-labelledby="page-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">Admin only</p>
          <h1 id="page-title">User Management</h1>
          <p>
            Manage synthetic administrator, doctor, and nurse accounts for local
            access control.
          </p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={() => setDialog({ type: 'create' })}
        >
          Add User
        </button>
      </div>

      <div className="filters-bar" aria-label="User filters">
        <label>
          Search
          <input
            type="search"
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
            placeholder="Name or email"
          />
        </label>
        <label>
          Role
          <select
            value={filters.role}
            onChange={(event) =>
              updateFilters({ role: event.target.value as AuthRole | 'all' })
            }
          >
            <option value="all">All roles</option>
            <option value="admin">Administrators</option>
            <option value="doctor">Doctors</option>
            <option value="nurse">Nurses</option>
          </select>
        </label>
        <label>
          Status
          <select
            value={filters.status}
            onChange={(event) =>
              updateFilters({
                status: event.target.value as AccountStatus | 'all',
              })
            }
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <button
          type="button"
          className="secondary-button"
          onClick={() => void loadUsers()}
        >
          Retry
        </button>
      </div>

      {error ? (
        <div className="error-summary" role="alert">
          {error}
        </div>
      ) : null}

      {isLoading ? <p className="table-state">Loading users...</p> : null}

      {!isLoading && users.length === 0 ? (
        <p className="table-state">No users match the current filters.</p>
      ) : null}

      {!isLoading && users.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.uid}>
                  <td>{user.displayName}</td>
                  <td>{user.email}</td>
                  <td>{getRoleLabel(user.role)}</td>
                  <td>
                    <span className={`status-pill ${user.status}`}>
                      {statusLabel(user.status)}
                    </span>
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        onClick={() => setDialog({ type: 'details', user })}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => setDialog({ type: 'edit', user })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDialog({ type: 'role', user, role: user.role })
                        }
                      >
                        Role
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDialog({
                            type: 'status',
                            user,
                            status:
                              user.status === 'active' ? 'inactive' : 'active',
                          })
                        }
                      >
                        {user.status === 'active' ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="pagination-row">
        <button
          type="button"
          className="secondary-button"
          disabled={filters.page <= 1}
          onClick={() => updateFilters({ page: filters.page - 1 })}
        >
          Previous
        </button>
        <span>
          Page {filters.page} of {pageCount}
        </span>
        <button
          type="button"
          className="secondary-button"
          disabled={!hasNextPage}
          onClick={() => updateFilters({ page: filters.page + 1 })}
        >
          Next
        </button>
      </div>

      <UserDialog
        dialog={dialog}
        onClose={() => setDialog(null)}
        onSaved={() => void loadUsers()}
      />
    </section>
  )
}

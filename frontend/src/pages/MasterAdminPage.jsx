import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Clock, RefreshCw, LogOut } from 'lucide-react';
import {
  getAuditLogs,
  getAdmins,
  createAdmin,
  resetAdminPassword,
  adminLogout,
} from '../api/adminApi';
import { formatShortDate } from '../utils/constants';

const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;
import { Button } from '../components/Button';
import { ErrorMessage } from '../components/ErrorMessage';

export function MasterAdminPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('admins');
  const [admins, setAdmins] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const handleAuthError = useCallback(
    (err) => {
      const status = err?.response?.status;
      if (status === 401) {
        adminLogout();
        navigate('/admin/login', { replace: true });
        return true;
      }
      if (status === 403) {
        navigate('/admin/dashboard', { replace: true });
        return true;
      }
      return false;
    },
    [navigate]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [adminsRes, logsRes] = await Promise.all([getAdmins(), getAuditLogs()]);
      setAdmins(adminsRes?.data || []);
      setAuditLogs(logsRes?.data || []);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(extractErrorMessage(err, 'Failed to load master admin data.'));
      }
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    document.title = 'Master Admin — CampusFind';
    loadData();
  }, [loadData]);

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-dashboard-container animate-fade-in">
      <header className="admin-header-bar">
        <div>
          <h1 className="admin-page-title">Master Admin</h1>
          <p className="admin-page-sub">Manage staff admin accounts and review anonymized case history.</p>
        </div>
        <div className="admin-header-actions">
          <Button variant="secondary" className="btn-sm" icon={RefreshCw} onClick={loadData} disabled={loading}>
            Refresh
          </Button>
          <Button variant="secondary" className="btn-sm" icon={LogOut} onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      </header>

      {error && <ErrorMessage title="Error" message={error} onDismiss={() => setError('')} />}

      {feedback.message && (
        <div className={`alert-box ${feedback.type === 'error' ? 'alert-danger' : 'alert-success'}`} role="status">
          <div className="alert-content">{feedback.message}</div>
        </div>
      )}

      <div className="admin-tabs-bar" role="tablist" aria-label="Master admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'admins'}
          className={`admin-tab-btn ${activeTab === 'admins' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('admins')}
        >
          <Shield size={15} aria-hidden="true" />
          <span>Admin Accounts</span>
          <span className="tab-count">{admins.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`admin-tab-btn ${activeTab === 'history' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <Clock size={15} aria-hidden="true" />
          <span>Case History</span>
          <span className="tab-count">{auditLogs.length}</span>
        </button>
      </div>

      {activeTab === 'admins' && (
        <section className="admin-tab-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form
            className="detail-box"
            onSubmit={async (e) => {
              e.preventDefault();
              setFeedback({ type: '', message: '' });
              setIsCreatingAdmin(true);
              try {
                const res = await createAdmin({
                  username: newAdminUsername,
                  password: newAdminPassword,
                });
                setFeedback({ type: 'success', message: res.message || 'Admin created.' });
                setNewAdminUsername('');
                setNewAdminPassword('');
                await loadData();
              } catch (err) {
                if (!handleAuthError(err)) {
                  setFeedback({ type: 'error', message: extractErrorMessage(err, 'Failed to create admin.') });
                }
              } finally {
                setIsCreatingAdmin(false);
              }
            }}
          >
            <h2 className="admin-section-title" style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
              Add New Admin
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="new-admin-username" className="form-label">Username *</label>
                <input
                  id="new-admin-username"
                  type="text"
                  className="form-control"
                  value={newAdminUsername}
                  onChange={(e) => setNewAdminUsername(e.target.value)}
                  placeholder="e.g. staff_alex"
                  required
                  minLength={3}
                  disabled={isCreatingAdmin}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="new-admin-password" className="form-label">Password *</label>
                <input
                  id="new-admin-password"
                  type="password"
                  className="form-control"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                  disabled={isCreatingAdmin}
                />
              </div>
              <div>
                <Button type="submit" variant="primary" loading={isCreatingAdmin}>
                  Add Admin
                </Button>
              </div>
            </div>
          </form>

          {resetTarget && (
            <form
              className="detail-box"
              onSubmit={async (e) => {
                e.preventDefault();
                setFeedback({ type: '', message: '' });
                setIsResettingPassword(true);
                try {
                  const res = await resetAdminPassword(resetTarget._id, resetPasswordValue);
                  setFeedback({ type: 'success', message: res.message || 'Password updated.' });
                  setResetTarget(null);
                  setResetPasswordValue('');
                } catch (err) {
                  if (!handleAuthError(err)) {
                    setFeedback({ type: 'error', message: extractErrorMessage(err, 'Failed to reset password.') });
                  }
                } finally {
                  setIsResettingPassword(false);
                }
              }}
            >
              <h3 className="admin-section-title" style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
                Reset Password for <strong>{resetTarget.username}</strong>
              </h3>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'end' }}>
                <div className="form-group" style={{ marginBottom: 0, flex: '1 1 240px' }}>
                  <label htmlFor="reset-admin-password" className="form-label">New Password *</label>
                  <input
                    id="reset-admin-password"
                    type="password"
                    className="form-control"
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    placeholder="Min 6 characters"
                    required
                    minLength={6}
                    disabled={isResettingPassword}
                  />
                </div>
                <Button type="submit" variant="primary" loading={isResettingPassword}>
                  Save Password
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setResetTarget(null);
                    setResetPasswordValue('');
                  }}
                  disabled={isResettingPassword}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}

          <div className="table-wrap">
            <table className="case-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((adm) => (
                  <tr key={adm._id}>
                    <td><strong>{adm.username}</strong></td>
                    <td><span className="status-badge status-review">{adm.role || 'admin'}</span></td>
                    <td>{formatShortDate(adm.createdAt)}</td>
                    <td>
                      <Button
                        variant="secondary"
                        className="btn-sm"
                        onClick={() => {
                          setResetTarget({ _id: adm._id, username: adm.username });
                          setResetPasswordValue('');
                        }}
                      >
                        Reset Password
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'history' && (
        <section className="admin-tab-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {auditLogs.length === 0 ? (
            <div className="empty-state-box">
              <Clock size={32} aria-hidden="true" />
              <h3 className="empty-state-title">No case history yet</h3>
              <p className="empty-state-desc">Resolved and purged cases will appear here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="case-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Event</th>
                    <th>Category</th>
                    <th>Time to Resolve</th>
                    <th>Admin</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatShortDate(log.timestamp)}</td>
                      <td>
                        <span className={`status-badge ${log.eventType === 'rejected_purged' ? 'status-rejected' : 'status-handover'}`}>
                          {log.eventType === 'rejected_purged' ? 'Rejected & Purged' : 'Resolved'}
                        </span>
                      </td>
                      <td>{log.resolvedCategory || '—'}</td>
                      <td>{typeof log.timeToResolveDays === 'number' ? `${log.timeToResolveDays}d` : '—'}</td>
                      <td>{log.adminId || '—'}</td>
                      <td>{log.resolutionNote || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

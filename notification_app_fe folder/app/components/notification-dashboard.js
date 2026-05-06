"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

const DEFAULT_BASE_URL = process.env.NEXT_PUBLIC_NOTIFICATION_BACKEND_URL || 'http://localhost:4000/api/notifications';
const TYPE_OPTIONS = ['All', 'Event', 'Result', 'Placement'];

function normalizeType(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized || normalized === 'all') {
    return 'all';
  }
  return normalized;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString();
}

function scoreNotification(notification, index) {
  const baseWeights = {
    placement: 3,
    result: 2,
    event: 1
  };

  const typeScore = baseWeights[String(notification.type || '').toLowerCase()] || 0;
  const recencyScore = Math.max(0, 24 - index);

  return typeScore * 10 + recencyScore;
}

function normalizeNotification(notification, index) {
  const type = String(notification.type || notification.Type || 'event').toLowerCase();
  const message = notification.message || notification.Message || 'Untitled notification';
  const timestamp = notification.timestamp || notification.Timestamp || '';
  const id = notification.id || notification.ID || `notification-${index}`;

  return {
    id,
    type,
    message,
    timestamp,
    score: notification.score ?? scoreNotification({ type }, index)
  };
}

function buildUrl({ page, limit, notificationType }) {
  const url = new URL(DEFAULT_BASE_URL);

  if (page) {
    url.searchParams.set('page', String(page));
  }

  if (limit) {
    url.searchParams.set('limit', String(limit));
  }

  if (notificationType && notificationType !== 'all') {
    url.searchParams.set('notification_type', notificationType);
  }

  return url.toString();
}

export default function NotificationDashboard({ mode = 'all' }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(mode === 'priority' ? 10 : 8);
  const [notificationType, setNotificationType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const title = mode === 'priority' ? 'Priority Inbox' : 'All Notifications';
  const subtitle = mode === 'priority'
    ? 'Focus on the limited top-N notifications, filtered by type.'
    : 'Browse the full feed with pagination and notification-type filtering.';

  async function loadNotifications() {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(buildUrl({ page, limit, notificationType }), {
        cache: 'no-store'
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || 'Failed to load notifications');
      }

      const normalized = Array.isArray(payload.notifications)
        ? payload.notifications.map(normalizeNotification)
        : [];

      setNotifications(normalized);
      setLastUpdated(new Date());
    } catch (loadError) {
      setError(loadError.message || 'Unable to load notifications');
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, notificationType, mode]);

  const visibleNotifications = useMemo(() => {
    const filtered = notifications.filter((notification) => {
      if (notificationType === 'all') {
        return true;
      }
      return notification.type === notificationType;
    });

    if (mode === 'priority') {
      return filtered.slice(0, limit);
    }

    return filtered;
  }, [limit, mode, notificationType, notifications]);

  const totalCount = notifications.length;
  const placementCount = notifications.filter((item) => item.type === 'placement').length;
  const resultCount = notifications.filter((item) => item.type === 'result').length;
  const eventCount = notifications.filter((item) => item.type === 'event').length;

  return (
    <main className="shell">
      <div className="container">
        <section className="hero">
          <div className="kicker">Campus notifications</div>
          <h1>{title}</h1>
          <p>{subtitle}</p>

          <div className="hero-grid">
            <div className="stats">
              <div className="stat">
                <strong>{totalCount}</strong>
                <span>Total loaded</span>
              </div>
              <div className="stat">
                <strong>{visibleNotifications.length}</strong>
                <span>Visible after filters</span>
              </div>
              <div className="stat">
                <strong>{placementCount}</strong>
                <span>Placement</span>
              </div>
              <div className="stat">
                <strong>{resultCount + eventCount}</strong>
                <span>Results + events</span>
              </div>
            </div>

            <div className="panel" style={{ padding: 18 }}>
              <strong style={{ display: 'block', marginBottom: 8 }}>Current mode</strong>
              <div style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
                {mode === 'priority'
                  ? 'Top-N view keeps the interface focused on the most important notifications.'
                  : 'Pagination and type filters help users scan the complete feed efficiently on desktop and mobile.'}
              </div>
              <div className="footer-note">
                Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'not loaded yet'}
              </div>
            </div>
          </div>
        </section>

        <nav className="panel navbar" aria-label="Primary navigation">
          <div className="brand">
            <strong>Affordmed Notifications</strong>
            <span>Protected API dashboard</span>
          </div>
          <div className="navlinks">
            <Link className={`navlink ${mode === 'all' ? 'active' : ''}`} href="/">
              All notifications
            </Link>
            <Link className={`navlink ${mode === 'priority' ? 'active' : ''}`} href="/priority">
              Priority inbox
            </Link>
          </div>
        </nav>

        <section className="panel controls" aria-label="Notification filters">
          <div className="field">
            <label htmlFor="notificationType">Notification type</label>
            <select
              id="notificationType"
              value={notificationType}
              onChange={(event) => setNotificationType(normalizeType(event.target.value))}
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option} value={option.toLowerCase()}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="limit">Limit</label>
            <input
              id="limit"
              type="number"
              min="1"
              max="50"
              value={limit}
              onChange={(event) => setLimit(Math.max(1, Number(event.target.value || 1)))}
            />
          </div>

          <div className="field">
            <label htmlFor="page">Page</label>
            <input
              id="page"
              type="number"
              min="1"
              value={page}
              onChange={(event) => setPage(Math.max(1, Number(event.target.value || 1)))}
            />
          </div>

          <div className="field">
            <label>Actions</label>
            <div className="toolbar">
              <button className="button" type="button" onClick={loadNotifications}>
                Refresh
              </button>
              <button
                className="button secondary"
                type="button"
                onClick={() => {
                  setPage(1);
                  setLimit(mode === 'priority' ? 10 : 8);
                  setNotificationType('all');
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </section>

        <div className="helper">
          The backend proxy forwards query parameters to the protected API: `limit`, `page`, and `notification_type`.
        </div>

        <section className="section">
          <div className="section-header">
            <div>
              <h2>{mode === 'priority' ? 'Top notifications' : 'All notifications'}</h2>
              <p>
                {error
                  ? 'Loading stopped because the API returned an error.'
                  : `Showing ${visibleNotifications.length} of ${totalCount} notification(s).`}
              </p>
            </div>
            <div className="toolbar">
              {mode === 'all' ? (
                <button className="button secondary" type="button" onClick={() => setPage((current) => current + 1)}>
                  Next page
                </button>
              ) : null}
            </div>
          </div>

          {loading ? <div className="panel loading">Loading notifications...</div> : null}
          {error ? <div className="panel error">{error}</div> : null}
          {!loading && !error && visibleNotifications.length === 0 ? (
            <div className="panel empty">No notifications match the current filters.</div>
          ) : null}

          <div className="grid">
            {visibleNotifications.map((notification, index) => (
              <article key={notification.id} className="card">
                <div className="card-head">
                  <span className={`tag ${notification.type}`}>{notification.type}</span>
                  <div className="meta">
                    <span>#{index + 1}</span>
                    <span>{formatDate(notification.timestamp)}</span>
                  </div>
                </div>
                <h3>{notification.message}</h3>
                <p className="body">
                  This notification is pulled from the protected service, normalized in the backend, and rendered in a responsive card layout.
                </p>
                <div className="score">Priority score {notification.score.toFixed(1)}</div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

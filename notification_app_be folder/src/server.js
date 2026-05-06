const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;
const DEFAULT_API_URL = 'http://20.207.122.201/evaluation-service/notifications';

app.use(cors());
app.use(express.json());

function buildRemoteUrl({ limit, page, notificationType }) {
  const url = new URL(process.env.NOTIFICATION_API_URL || DEFAULT_API_URL);

  if (limit) {
    url.searchParams.set('limit', String(limit));
  }

  if (page) {
    url.searchParams.set('page', String(page));
  }

  if (notificationType) {
    url.searchParams.set('notification_type', String(notificationType));
  }

  return url.toString();
}

function buildHeaders() {
  const headers = { Accept: 'application/json' };

  if (process.env.NOTIFICATION_API_HEADERS) {
    try {
      Object.assign(headers, JSON.parse(process.env.NOTIFICATION_API_HEADERS));
    } catch (error) {
      throw new Error('NOTIFICATION_API_HEADERS must contain valid JSON');
    }
  }

  const token = process.env.NOTIFICATION_API_TOKEN || process.env.NOTIFICATION_API_BEARER;
  if (token && !headers.Authorization) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }

  return headers;
}

function mapNotification(notification) {
  return {
    id: notification.ID ?? notification.id,
    type: String(notification.Type ?? notification.type ?? ''),
    message: notification.Message ?? notification.message ?? '',
    timestamp: notification.Timestamp ?? notification.timestamp ?? '',
  };
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/notifications', async (req, res) => {
  try {
    const { limit, page, notification_type: notificationType } = req.query;
    const remoteUrl = buildRemoteUrl({ limit, page, notificationType });
    const response = await fetch(remoteUrl, { headers: buildHeaders() });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({
        message: 'Unable to fetch notifications',
        status: response.status,
        details: errorText
      });
    }

    const payload = await response.json();
    const notifications = Array.isArray(payload.notifications) ? payload.notifications.map(mapNotification) : [];

    res.json({
      notifications,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : notifications.length,
      notification_type: notificationType || 'all',
      total: notifications.length
    });
  } catch (error) {
    res.status(500).json({
      message: 'Backend failed to proxy notifications',
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Notification backend running on http://localhost:${PORT}`);
});

const PriorityInbox = require('./priorityInbox');
const Notification = require('./notification');

const DEFAULT_API_URL = 'http://20.207.122.201/evaluation-service/notifications';

function getFetchImpl() {
    if (typeof fetch === 'function') {
        return fetch.bind(globalThis);
    }

    throw new Error('Global fetch is not available in this runtime.');
}

function buildHeaders() {
    const headers = {
        Accept: 'application/json'
    };

    if (process.env.NOTIFICATION_API_HEADERS) {
        try {
            const extraHeaders = JSON.parse(process.env.NOTIFICATION_API_HEADERS);
            Object.assign(headers, extraHeaders);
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

function parseTopN() {
    const rawValue = process.argv[2] || process.env.TOP_NOTIFICATIONS || '10';
    const parsed = Number.parseInt(rawValue, 10);

    if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid top-N value: ${rawValue}`);
    }

    return parsed;
}

async function fetchNotifications({ fetchImpl = getFetchImpl(), url = process.env.NOTIFICATION_API_URL || DEFAULT_API_URL } = {}) {
    const response = await fetchImpl(url, {
        method: 'GET',
        headers: buildHeaders()
    });

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Notifications API returned 401 Unauthorized. Set NOTIFICATION_API_TOKEN or NOTIFICATION_API_HEADERS.');
        }

        throw new Error(`Notifications API request failed with status ${response.status}`);
    }

    const payload = await response.json();

    if (!payload || !Array.isArray(payload.notifications)) {
        throw new Error('Notifications API response did not include a notifications array');
    }

    return payload.notifications;
}

function buildInbox(apiNotifications) {
    const inbox = new PriorityInbox();

    apiNotifications.map(Notification.fromApi).forEach(notification => inbox.addNotification(notification));

    return inbox;
}

function formatNotification(notification, index) {
    const timestamp = notification.timestamp instanceof Date ? notification.timestamp.toLocaleString() : String(notification.timestamp);
    return [
        `${index + 1}. [${String(notification.type).toUpperCase()}] ${notification.message}`,
        `   ID: ${notification.id} | Weight: ${notification.weight.toFixed(3)} | Timestamp: ${timestamp}`
    ].join('\n');
}

async function main() {
    const topN = parseTopN();
    const apiNotifications = await fetchNotifications();
    const inbox = buildInbox(apiNotifications);
    const topNotifications = inbox.getTopUnread(topN);

    console.log('Stage 1 - Priority Inbox');
    console.log(`Source: ${process.env.NOTIFICATION_API_URL || DEFAULT_API_URL}`);
    console.log(`Total notifications fetched: ${apiNotifications.length}`);
    console.log(`Unread notifications ranked: ${topNotifications.length}`);
    console.log('');
    console.log(`Top ${topN} most important unread notifications:`);

    topNotifications.forEach((notification, index) => {
        console.log(formatNotification(notification, index));
    });
}

if (require.main === module) {
    main().catch(error => {
        console.error('Stage 1 failed:', error.message || error);
        process.exitCode = 1;
    });
}

module.exports = {
    fetchNotifications,
    buildInbox,
    main,
    parseTopN,
    buildHeaders
};

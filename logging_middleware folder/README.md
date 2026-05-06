# Stage 1 - Priority Inbox

This folder contains the Stage 1 solution for the campus notifications task. It fetches notifications from the protected API, ranks unread items by a combination of type and recency, and prints the top N most important results.

Run it with:

```bash
node example.js
```

Optional environment variables:

- `TOP_NOTIFICATIONS` sets how many items to display.
- `NOTIFICATION_API_URL` overrides the default notifications endpoint.
- `NOTIFICATION_API_TOKEN` or `NOTIFICATION_API_BEARER` sets a bearer token for the protected route.
- `NOTIFICATION_API_HEADERS` accepts a JSON object for any custom headers.

How it works:

- `example.js` fetches the API response and normalizes it into `Notification` objects.
- `notification.js` converts the API payload into a weighted notification model.
- `priorityInbox.js` retrieves the top N unread notifications with a min-heap approach.

The local test server in `server.js` is only for experimenting with the logging middleware and is not part of Stage 1.

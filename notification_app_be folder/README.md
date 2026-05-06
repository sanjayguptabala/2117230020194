# Notification App Backend

Express proxy for the protected notifications API. It forwards `limit`, `page`, and `notification_type` query parameters to the upstream service and exposes a local `/api/notifications` endpoint for the frontend.

## Run

```bash
npm install
npm start
```

## Environment

- `PORT` defaults to `4000`
- `NOTIFICATION_API_URL` overrides the upstream service URL
- `NOTIFICATION_API_TOKEN` or `NOTIFICATION_API_BEARER` adds bearer auth
- `NOTIFICATION_API_HEADERS` accepts extra JSON headers

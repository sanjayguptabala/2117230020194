# Notification System Design

## Stage 1 Overview

Stage 1 consumes the protected notifications API, converts each item into a weighted notification model, and displays the top N unread notifications in priority order.

The solution does not store notifications in a database and does not hard-code notification data. All ranking happens in memory after the API response is fetched.

## API Contract

- Endpoint: `GET http://20.207.122.201/evaluation-service/notifications`
- Expected payload: an object with a `notifications` array
- Each notification contains fields like `ID`, `Type`, `Message`, and `Timestamp`

## Ranking Rule

Notifications are ranked with a dynamic weight that favors:

1. Placement notifications
2. Result notifications
3. Event notifications
4. More recent timestamps over older timestamps

## Implementation Notes

- `notification.js` normalizes API payloads into domain objects.
- `priorityInbox.js` retrieves the top N unread notifications with a min-heap.
- `example.js` is the runnable entry point for the Stage 1 output.

## Stage 2 Overview

Stage 2 adds a responsive frontend and a lightweight backend proxy. The frontend renders two separate pages: one for the full notification feed and one for the priority inbox view with top-N and type filtering.

The backend proxy forwards `limit`, `page`, and `notification_type` to the protected upstream API and keeps the auth details out of the browser.

## Stage 2 Frontend Notes

- `notification_app_fe folder` contains the Next.js app.
- The homepage shows all notifications with pagination and filter controls.
- The priority page emphasizes the top-N inbox view.
- The UI is intentionally responsive for both desktop and mobile layouts.

## Stage 2 Backend Notes

- `notification_app_be folder` contains the Express proxy.
- The proxy exposes `/api/notifications` and `/health`.
- Auth headers and the upstream URL are configured through environment variables.

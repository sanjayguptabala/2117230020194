# Campus Notifications Microservice - Stage 1: Priority Inbox

## Problem Statement

Implement an efficient Priority Inbox system that displays the top N (10) most important unread notifications first, based on a combination of weight adjustment and recency. The solution should handle thousands of notifications efficiently.

## Design Overview

### Key Components

#### 1. **Notification Class**
The `Notification` class represents a single notification with:
- **Attributes**: id, userId, type (placement/event/result), message, priority (1-10), timestamp, read status
- **Dynamic Weight**: Calculated based on priority, recency, and type

**Weight Calculation Formula:**
```
weight = (priority/10) × recencyFactor × typeBoost

Where:
  - priority/10: Normalizes priority to 0-1 range
  - recencyFactor: e^(-hours_since/24) - decays over 24 hours
  - typeBoost: placement(1.3) > result(1.1) > event(0.9)
```

**Example:**
- Placement notification with priority 10, 2 hours old: `(10/10) × 0.924 × 1.3 ≈ 1.20`
- Event notification with priority 5, 36 hours old: `(5/10) × 0.132 × 0.9 ≈ 0.06`

#### 2. **PriorityInbox Class**
Manages notifications with efficient top-N retrieval using a **min-heap** data structure.

### Algorithm: Top-N Retrieval using Min-Heap

**Time Complexity:** O(n log k)
**Space Complexity:** O(k)

Where:
- `n` = total number of unread notifications
- `k` = top N to retrieve (typically 10)

**Steps:**
1. Filter all unread notifications from the inbox
2. If `count ≤ k`, sort and return all
3. Otherwise, iterate through unread notifications:
   - Maintain a min-heap of size k
   - For each notification:
     - Update its weight (dynamic recency)
     - If heap size < k, add notification (bubble up)
     - Else if notification weight > heap minimum, replace min (bubble down)
4. Sort final heap in descending order for display

**Why Min-Heap?**
- We only need to keep track of k best items from n items
- Min-heap maintains the **minimum element at root**
- When a new element is larger than the minimum, we evict the minimum (bubbling down)
- This is much faster than sorting all n items: O(n log k) vs O(n log n)

### Why This Approach Works

1. **Efficient for Large Datasets:**
   - 1M notifications, top 10 needed: O(1M log 10) ≈ O(3.3M) ← Much better than O(1M log 1M) ≈ O(20M)

2. **Dynamic Recency:**
   - Weights are recalculated on-the-fly based on current time
   - Notifications decay in importance over time
   - Recent critical notifications bubble to the top

3. **Type-Based Prioritization:**
   - Placement announcements (job/internship offers) are highest priority
   - Results are medium priority
   - Events are lower priority
   - This reflects real-world importance for students

4. **Scalability:**
   - Method handles inbox overflow elegantly (prunes old notifications)
   - O(n log k) allows handling thousands of notifications efficiently

## Implementation Details

### Methods

**`getTopUnread(topN = 10)`**
- Returns top N most important unread notifications
- Dynamically updates weights based on current time
- Complexity: O(n log k)

**`getAllUnread()`**
- Returns all unread notifications sorted by importance
- Complexity: O(n log n)

**`getNotificationsForUser(userId, topN)`**
- Filters notifications for a specific user
- Complexity: O(n)

**`markAsRead(notificationId)`**
- Mark a notification as read
- Complexity: O(n)

**`_bubbleUp(heap, index)` & `_bubbleDown(heap, index)`**
- Maintain min-heap property during insertions and deletions
- Complexity: O(log k) each

## Example Output

```
TOP 10 MOST IMPORTANT UNREAD NOTIFICATIONS:

1. [PLACEMENT] Google offering interview - Immediate action needed (weight: 1.201)
2. [PLACEMENT] Amazon portal opened for applications (weight: 1.075)
3. [PLACEMENT] Internship offer from Microsoft (weight: 0.829)
4. [RESULT] Final exam results posted (weight: 0.696)
5. [RESULT] Mid-semester marks released (weight: 0.527)
6. [EVENT] Coding contest announcement (weight: 0.349)
7. [EVENT] Hackathon registration extended (weight: 0.348)
8. [EVENT] Workshop on Machine Learning (weight: 0.306)
9. [EVENT] Sports day registration open (weight: 0.152)
10. [EVENT] Alumni talk session scheduled (weight: 0.087)
```

## Performance Analysis

### Comparison Table

| Operation | Traditional Sort | Min-Heap Approach |
|-----------|------------------|------------------|
| 1K notifications, top 10 | O(10,000 log 1K) | O(1K log 10) |
| 1M notifications, top 10 | O(10M log 1M) | O(1M log 10) |
| Memory for top 10 | O(1K) | O(10) |

## Future Enhancements

1. **Caching:** Implement Redis caching for frequently accessed top-10 lists
2. **Personalization:** Learn user reading patterns to adjust weight formula
3. **Categories:** Filter by notification type before retrieving top N
4. **Real-Time Updates:** Use WebSockets to push notifications as they arrive
5. **Database Indexing:** Store with indexed priority + timestamp for faster queries

## Running the Example

```bash
# Run the example demonstration
node example.js

# Output shows:
# - Initial top 10 notifications
# - Inbox statistics
# - Behavior after marking some as read
# - Dynamic weight recalculation
```

## Testing

Run tests to verify correctness:
```bash
node example.js
```

The example demonstrates:
- ✅ Prioritizing placement > result > event notifications
- ✅ Boosting recent notifications
- ✅ Efficiently retrieving top 10 from 10 items
- ✅ Dynamic recalculation after state changes
- ✅ Marking notifications as read

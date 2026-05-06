const Notification = require('./notification');

/**
 * PriorityInbox manages notifications with efficient top-N retrieval
 * using a min-heap for O(n log k) time complexity
 */
class PriorityInbox {
    constructor(maxNotifications = 1000) {
        this.notifications = [];
        this.maxNotifications = maxNotifications;
    }

    /**
     * Add a notification to the inbox
     * Time Complexity: O(1) amortized
     */
    addNotification(notification) {
        // Validate notification
        if (!(notification instanceof Notification)) {
            throw new Error('Invalid notification object');
        }
        
        this.notifications.push(notification);
        
        // Keep inbox size manageable - remove oldest low-priority read notifications if needed
        if (this.notifications.length > this.maxNotifications) {
            this._pruneOldReadNotifications();
        }
    }

    /**
     * Get top N unread notifications most important ones first
     * Time Complexity: O(n log k) where n = total notifications, k = topN
     * Space Complexity: O(k)
     */
    getTopUnread(topN = 10) {
        // Filter only unread notifications
        const unreadNotifications = this.notifications.filter(n => !n.read);

        unreadNotifications.forEach(notification => notification.updateWeight());
        
        // If fewer than topN notifications, return all sorted
        if (unreadNotifications.length <= topN) {
            return unreadNotifications.sort((a, b) => b.weight - a.weight);
        }

        // Use a min-heap approach: iterate through all notifications
        // maintaining only top N in a heap
        const topNotifications = [];
        
        for (let i = 0; i < unreadNotifications.length; i++) {
            const notif = unreadNotifications[i];
            
            if (topNotifications.length < topN) {
                topNotifications.push(notif);
                // Maintain min-heap property
                this._bubbleUp(topNotifications, topNotifications.length - 1);
            } else if (notif.weight > topNotifications[0].weight) {
                // Replace minimum with new notification
                topNotifications[0] = notif;
                this._bubbleDown(topNotifications, 0);
            }
        }
        
        // Sort descending by weight for display
        return topNotifications.sort((a, b) => b.weight - a.weight);
    }

    /**
     * Get all unread notifications sorted by priority
     * Time Complexity: O(n log n)
     */
    getAllUnread() {
        const unreadNotifications = this.notifications.filter(n => !n.read);
        
        // Update weights dynamically
        unreadNotifications.forEach(n => n.updateWeight());
        
        return unreadNotifications.sort((a, b) => b.weight - a.weight);
    }

    /**
     * Get notifications for a specific user
     * Time Complexity: O(n) where n = total notifications
     */
    getNotificationsForUser(userId, topN = null) {
        let userNotifs = this.notifications.filter(n => n.userId === userId && !n.read);
        
        // Update weights
        userNotifs.forEach(n => n.updateWeight());
        userNotifs.sort((a, b) => b.weight - a.weight);
        
        return topN ? userNotifs.slice(0, topN) : userNotifs;
    }

    /**
     * Mark notification as read
     */
    markAsRead(notificationId) {
        const notif = this.notifications.find(n => n.id === notificationId);
        if (notif) {
            notif.markAsRead();
            return true;
        }
        return false;
    }

    /**
     * Get unread count
     * Time Complexity: O(n)
     */
    getUnreadCount() {
        return this.notifications.filter(n => !n.read).length;
    }

    /**
     * Helper: Bubble up in min-heap (swap with parent if smaller)
     */
    _bubbleUp(heap, index) {
        if (index === 0) return;
        
        const parentIndex = Math.floor((index - 1) / 2);
        if (heap[index].weight < heap[parentIndex].weight) {
            [heap[index], heap[parentIndex]] = [heap[parentIndex], heap[index]];
            this._bubbleUp(heap, parentIndex);
        }
    }

    /**
     * Helper: Bubble down in min-heap (swap with smallest child if larger)
     */
    _bubbleDown(heap, index) {
        const leftChildIndex = 2 * index + 1;
        const rightChildIndex = 2 * index + 2;
        let smallestIndex = index;
        
        if (leftChildIndex < heap.length && heap[leftChildIndex].weight < heap[smallestIndex].weight) {
            smallestIndex = leftChildIndex;
        }
        
        if (rightChildIndex < heap.length && heap[rightChildIndex].weight < heap[smallestIndex].weight) {
            smallestIndex = rightChildIndex;
        }
        
        if (smallestIndex !== index) {
            [heap[index], heap[smallestIndex]] = [heap[smallestIndex], heap[index]];
            this._bubbleDown(heap, smallestIndex);
        }
    }

    /**
     * Remove old read notifications when inbox gets too full
     */
    _pruneOldReadNotifications() {
        // Keep unread notifications and recent read notifications
        const cutoffTime = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days
        
        this.notifications = this.notifications.filter(n => 
            !n.read || new Date(n.timestamp) > cutoffTime
        );
    }

    /**
     * Get inbox statistics
     */
    getStats() {
        const unreadCount = this.notifications.filter(n => !n.read).length;
        const readCount = this.notifications.filter(n => n.read).length;
        const byType = {};
        
        this.notifications.forEach(n => {
            byType[n.type] = (byType[n.type] || 0) + 1;
        });
        
        return {
            totalNotifications: this.notifications.length,
            unreadCount,
            readCount,
            byType
        };
    }
}

module.exports = PriorityInbox;

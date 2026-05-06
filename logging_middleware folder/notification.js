const PRIORITY_BY_TYPE = {
    placement: 10,
    result: 7,
    event: 4
};

function parseTimestamp(timestamp) {
    if (timestamp instanceof Date) {
        return new Date(timestamp.getTime());
    }

    if (!timestamp) {
        return new Date();
    }

    if (typeof timestamp === 'string') {
        const normalized = timestamp.includes('T') ? timestamp : timestamp.replace(' ', 'T');
        const parsed = new Date(normalized);

        if (!Number.isNaN(parsed.getTime())) {
            return parsed;
        }
    }

    const fallback = new Date(timestamp);
    if (Number.isNaN(fallback.getTime())) {
        throw new Error(`Invalid timestamp: ${timestamp}`);
    }

    return fallback;
}

/**
 * Notification class representing a single notification
 */
class Notification {
    constructor(id, userId, type, message, priority = 5, timestamp = null) {
        this.id = id;
        this.userId = userId;
        this.type = type; // 'placement', 'event', 'result'
        this.message = message;
        this.priority = priority; // 1-10, where 10 is highest
        this.timestamp = parseTimestamp(timestamp);
        this.read = false;
        this.weight = this._calculateWeight();
    }

    static fromApi(notification) {
        if (!notification || typeof notification !== 'object') {
            throw new Error('Invalid notification payload');
        }

        const id = notification.ID ?? notification.id;
        const type = String(notification.Type ?? notification.type ?? '').toLowerCase();
        const message = notification.Message ?? notification.message ?? '';
        const priority = PRIORITY_BY_TYPE[type] ?? 5;
        const timestamp = notification.Timestamp ?? notification.timestamp ?? null;

        if (!id) {
            throw new Error('Notification is missing an ID');
        }

        if (!type) {
            throw new Error(`Notification ${id} is missing a type`);
        }

        if (!message) {
            throw new Error(`Notification ${id} is missing a message`);
        }

        const mapped = new Notification(id, notification.userId || 'api', type, message, priority, timestamp);
        mapped.read = Boolean(notification.Read ?? notification.read ?? false);

        return mapped;
    }

    _calculateWeight() {
        // Weight based on priority level
        const priorityMultiplier = this.priority / 10;
        
        // Recency factor: newer notifications get boosted
        // Decay over time (older than 24 hours gets lower score)
        const now = new Date();
        const hoursSinceNotification = (now - new Date(this.timestamp)) / (1000 * 60 * 60);
        const recencyFactor = Math.max(0.1, Math.exp(-hoursSinceNotification / 24));
        
        // Type-based boost (placements > results > events)
        const typeBoosts = {
            'placement': 1.3,
            'result': 1.1,
            'event': 0.9
        };
        const typeBoost = typeBoosts[this.type] || 1.0;
        
        // Base importance score
        this.weight = priorityMultiplier * recencyFactor * typeBoost;
        return this.weight;
    }

    updateWeight() {
        return this._calculateWeight();
    }

    markAsRead() {
        this.read = true;
    }

    toString() {
        return `[${this.type.toUpperCase()}] ${this.message} (priority: ${this.priority}, weight: ${this.weight.toFixed(3)})`;
    }
}

module.exports = Notification;

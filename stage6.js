
const weights = {
    Result: 100,
    Placement: 80,
    Event: 50
};

function getTopNotifications(notifications, limit = 10) {
    const now = new Date();

    notifications.forEach(notification => {
        const ageMinutes =
            (now - new Date(notification.Timestamp)) / (1000 * 60);

        const recencyScore = Math.max(0, 100 - ageMinutes);

        notification.priority =
            (weights[notification.Type] || 0) + recencyScore;
    });

    notifications.sort((a, b) => b.priority - a.priority);

    return notifications.slice(0, limit);
}

module.exports = getTopNotifications;

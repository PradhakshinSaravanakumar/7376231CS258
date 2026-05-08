const https = require('https');
const http = require('http');
class NotificationPriorityInbox {
    constructor(topN= 10) {
        this.topN = topN;
        this.priorityHeap = [];
        this.notificationCache = new Map();
        this.typeWeights = {
            'Placement': 4,
            'Mid-sem' : 3,
            'Result': 2,
            'Event' : 1
        }
    }
    async fetchNotifications(apiUrl = "http://4.224.186.213/evaluation-service/notifications"){
        return new Promise((resolve, reject) => {
            const Url = new URL(apiUrl); 
            const protocol = Url.protocol === 'https:' ? https : http;
            const options = {
                hostname: Url.hostname,
                port: Url.port,
                path: Url.pathname + Url.search,
                method: 'GET',
                timeout: 10000
            };
            const req = protocol.request(options, (res) => {
                let data = '';
                res.on('data', (chunk) => {
                    data += chunk;
                }
                );
                res.on('end', () => {
                    try {
                        const notifications = JSON.parse(data);
                        resolve(notifications);
                    } catch (error) {
                        reject(new Error('Failed to parse notifications: ' + error.message));
                    }   
                });
            });
            req.on('error', (error) => {
                reject(new Error('Failed to fetch notifications: ' + error.message));
            });
            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Request timed out while fetching notifications'));
            });
            req.end();
        });
    }       
    calculateRecencyScore(timestampString) {
        try {            
            const timestamp = new Date(timestampStr.replace(' ', 'T'));
            const now = new Date();
            const hoursDiff = Math.floor((now - timestamp) / (1000 * 60 * 60));
            const recencyScore = Math.max(0, 100 - (hoursDiff * 2));
            return recencyScore;
 
        } catch (error) {
            console.error('Error parsing timestamp:', error);
            return 0; 
        }
    }
    calculatePriority(notification) {
        const notificationType = notification.type || 'Event';
        const typeWeight = (this.typeWeights[notificationType] || 1) *100;
        const recencyScore = this.calculateRecencyScore(notification.timestamp || '');
        const priority = typeWeight + recencyScore;
        return priority;
    }
    addNotification(notification) {
        const notificationId = notification.id;
        if (this.notificationCache.has(notificationId)) {
            return;
        }
        const priority = this.calculatePriority(notification);
        this.notificationCache.set(notificationId, { ...notification, priority });
        this.priorityHeap.push(notification);
        this.priorityHeap.sort((a, b) => this.calculatePriority(b) - this.calculatePriority(a));
        if (this.priorityHeap.length > this.topN) {
            const removed = this.priorityHeap.pop();
            this.notificationCache.delete(removed.id);
        }
    }
    getTopNotifications() {
        return this.priorityHeap.slice(0, this.topN);
    }
}
module.exports = NotificationPriorityInbox;
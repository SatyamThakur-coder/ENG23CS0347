
# Notification System Design

## Stage 1 - API Design

### Get Notifications
GET /api/notifications?page=1&limit=20

Response:
```json
{
  "notifications":[
    {
      "id":"uuid",
      "type":"Placement",
      "message":"TCS Hiring Drive",
      "isRead":false,
      "createdAt":"2026-06-19T10:00:00Z"
    }
  ]
}
```

### Mark Notification Read
PATCH /api/notifications/{id}/read

### Mark All Notifications Read
PATCH /api/notifications/read-all

### Create Notification
POST /api/notifications

### Real Time Delivery
WebSocket is used to push notifications instantly.

Benefits:
- Low latency
- Bidirectional communication
- Reduced polling overhead

---

## Stage 2 - Database Design

Table: notifications

| Column | Type |
|----------|----------|
| id | UUID |
| student_id | BIGINT |
| type | ENUM |
| message | TEXT |
| is_read | BOOLEAN |
| created_at | TIMESTAMP |

Indexes:

```sql
CREATE INDEX idx_student_read
ON notifications(student_id,is_read);

CREATE INDEX idx_student_created
ON notifications(student_id,created_at DESC);
```

Scaling Strategy:
- Partition by created_at
- Redis caching
- Pagination
- Archiving old notifications

---

## Stage 3 - Query Optimization

Original Query:

```sql
SELECT *
FROM notifications
WHERE studentID=1042
AND isRead=false
ORDER BY createdAt ASC;
```

Problems:
- SELECT *
- Full row scan
- Sorting cost
- No pagination

Improved Query:

```sql
SELECT id,type,message,createdAt
FROM notifications
WHERE studentID=1042
AND isRead=false
ORDER BY createdAt DESC
LIMIT 50;
```

Composite Index:

```sql
CREATE INDEX idx_notifications
ON notifications(studentID,isRead,createdAt DESC);
```

Students receiving placement notifications in last 7 days:

```sql
SELECT DISTINCT studentID
FROM notifications
WHERE notificationType='Placement'
AND createdAt >= NOW() - INTERVAL '7 DAY';
```

---

## Stage 4 - Performance Improvement

Problem:
Every page load queries the database.

Solution:
Implement Redis Cache.

Flow:

User → Redis → Database

Cache Key:

notifications:{studentId}

Advantages:
- Lower DB load
- Faster response
- Better scalability

Tradeoffs:
- Cache invalidation complexity
- Slightly stale data

---

## Stage 5 - Large Scale Notification Delivery

Sequential processing is slow for 50,000 users.

Recommended Architecture:

HR Admin
→ Notification Service
→ Message Queue
→ Email Worker
→ Database Worker
→ Push Notification Worker

Recommended Technologies:
- Kafka
- RabbitMQ
- BullMQ

Benefits:
- Parallel processing
- Retry support
- Fault tolerance
- Horizontal scalability

---

## Stage 6 - Priority Inbox

Priority Score:

Priority = TypeWeight + RecencyScore

Weights:

- Result = 100
- Placement = 80
- Event = 50

Approach:
Maintain Top 10 notifications using a Min Heap.

Complexity:

O(N log 10)

This performs significantly better than sorting the entire dataset.

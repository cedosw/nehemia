ALTER TABLE notifications
    ADD COLUMN reminder_due_at TIMESTAMP NULL;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_person_id_request_id_reminder_due_at_unique UNIQUE (person_id, request_id, reminder_due_at);

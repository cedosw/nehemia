CREATE TABLE IF NOT EXISTS notifications
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    person_id  uuid                                NOT NULL,
    request_id uuid                                NULL,
    kind       VARCHAR(30)                         NOT NULL,
    channel    VARCHAR(20)                         NOT NULL,
    result     VARCHAR(20)                         NOT NULL,
    error      TEXT                                NULL,
    CONSTRAINT fk_notifications_person_id__id FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_notifications_request_id__id FOREIGN KEY (request_id) REFERENCES availability_requests (id) ON DELETE SET NULL ON UPDATE RESTRICT
);

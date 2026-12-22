CREATE TABLE IF NOT EXISTS push_tickets
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    device_id  uuid                                NOT NULL,
    ticket_id  VARCHAR(255)                        NOT NULL,
    sent_at    TIMESTAMP                           NOT NULL,
    CONSTRAINT fk_push_tickets_device_id__id FOREIGN KEY (device_id) REFERENCES bound_devices (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT push_tickets_ticket_id_unique UNIQUE (ticket_id)
);

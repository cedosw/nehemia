CREATE TABLE IF NOT EXISTS bound_devices
(
    id              uuid PRIMARY KEY,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id         uuid                                NOT NULL,
    token_hash      VARCHAR(64)                         NOT NULL,
    "name"          VARCHAR(100)                        NOT NULL,
    last_seen_at    TIMESTAMP                           NOT NULL,
    expo_push_token VARCHAR(255)                        NULL,
    is_push_allowed BOOLEAN                             NOT NULL,
    revoked_at      TIMESTAMP                           NULL,
    CONSTRAINT fk_bound_devices_user_id__id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT bound_devices_token_hash_unique UNIQUE (token_hash)
);

CREATE TABLE calendar_subscriptions
(
    id            uuid PRIMARY KEY,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id       uuid                                NOT NULL,
    token_hash    VARCHAR(64)                         NOT NULL,
    encrypted_url TEXT                                NOT NULL,
    CONSTRAINT fk_calendar_subscriptions_user_id__id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT calendar_subscriptions_user_id_unique UNIQUE (user_id),
    CONSTRAINT calendar_subscriptions_token_hash_unique UNIQUE (token_hash)
);

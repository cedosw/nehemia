CREATE TABLE IF NOT EXISTS personal_links
(
    id             uuid PRIMARY KEY,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id        uuid                                NOT NULL,
    token_hash     VARCHAR(64)                         NOT NULL,
    encrypted_link TEXT                                NOT NULL,
    revoked_at     TIMESTAMP                           NULL,
    CONSTRAINT fk_personal_links_user_id__id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT personal_links_token_hash_unique UNIQUE (token_hash)
);

CREATE UNIQUE INDEX personal_links_one_valid_per_user ON personal_links (user_id) WHERE revoked_at IS NULL;

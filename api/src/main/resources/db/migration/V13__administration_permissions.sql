CREATE TABLE IF NOT EXISTS administration_permissions
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id    uuid                                NOT NULL,
    CONSTRAINT fk_administration_permissions_user_id__id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT administration_permissions_user_id_unique UNIQUE (user_id)
);

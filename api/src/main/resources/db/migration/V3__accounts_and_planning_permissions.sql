ALTER TABLE users
    ALTER COLUMN keycloak_id DROP NOT NULL;
ALTER TABLE users
    ADD CONSTRAINT users_keycloak_id_unique UNIQUE (keycloak_id);

CREATE TABLE IF NOT EXISTS planning_permissions
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id    uuid                                NOT NULL,
    area_id    uuid                                NOT NULL,
    CONSTRAINT fk_planning_permissions_user_id__id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_planning_permissions_area_id__id FOREIGN KEY (area_id) REFERENCES areas (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT planning_permissions_user_id_area_id_unique UNIQUE (user_id, area_id)
);

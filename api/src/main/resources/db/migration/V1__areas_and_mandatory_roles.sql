DROP TABLE IF EXISTS user_roles;

CREATE TABLE IF NOT EXISTS areas
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "name"     VARCHAR(255)                        NOT NULL,
    CONSTRAINT areas_name_unique UNIQUE ("name")
);

ALTER TABLE roles
    DROP COLUMN category;
ALTER TABLE roles
    RENAME COLUMN "role" TO "name";
ALTER TABLE roles
    ADD COLUMN area_id uuid NOT NULL;
ALTER TABLE roles
    ADD COLUMN mandatory BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE roles
    ADD CONSTRAINT fk_roles_area_id__id FOREIGN KEY (area_id) REFERENCES areas (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE roles
    ADD CONSTRAINT roles_area_id_name_unique UNIQUE (area_id, "name");

ALTER TABLE event_assignements
    DROP CONSTRAINT fk_event_assignements_role_id__id;
ALTER TABLE event_assignements
    ADD CONSTRAINT fk_event_assignements_role_id__id FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

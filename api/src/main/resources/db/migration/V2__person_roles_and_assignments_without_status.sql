CREATE TABLE IF NOT EXISTS person_roles
(
    person_id uuid NOT NULL,
    role_id   uuid NOT NULL,
    CONSTRAINT pk_person_roles PRIMARY KEY (person_id, role_id),
    CONSTRAINT fk_person_roles_person_id__id FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_person_roles_role_id__id FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE RESTRICT
);

DROP TABLE IF EXISTS event_assignements;

CREATE TABLE IF NOT EXISTS event_assignments
(
    event_id  uuid NOT NULL,
    person_id uuid NOT NULL,
    role_id   uuid NOT NULL,
    CONSTRAINT pk_event_assignments PRIMARY KEY (event_id, person_id, role_id),
    CONSTRAINT fk_event_assignments_event_id__id FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_event_assignments_person_id__id FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_event_assignments_role_id__id FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE RESTRICT
);

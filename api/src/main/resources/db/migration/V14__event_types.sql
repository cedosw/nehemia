CREATE TABLE event_types
(
    id          uuid PRIMARY KEY,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "name"      VARCHAR(50)                         NOT NULL,
    color       VARCHAR(20)                         NOT NULL,
    is_default  BOOLEAN                             NOT NULL,
    is_archived BOOLEAN                             NOT NULL,
    CONSTRAINT chk_event_types_default_not_archived CHECK (NOT (is_default AND is_archived))
);

CREATE UNIQUE INDEX event_types_name_unique ON event_types (lower("name"));
CREATE UNIQUE INDEX event_types_single_default ON event_types (is_default) WHERE is_default;

INSERT INTO event_types (id, "name", color, is_default, is_archived)
VALUES (gen_random_uuid(), 'Gottesdienst', 'SALBEI', TRUE, FALSE),
       (gen_random_uuid(), 'Sondergottesdienst', 'HIMMEL', FALSE, FALSE),
       (gen_random_uuid(), 'Konzert', 'TON', FALSE, FALSE),
       (gen_random_uuid(), 'Gemeindefest', 'HONIG', FALSE, FALSE),
       (gen_random_uuid(), 'Feiertag', 'FLIEDER', FALSE, FALSE);

ALTER TABLE events
    ADD COLUMN event_type_id uuid;

UPDATE events
SET event_type_id = event_types.id
FROM event_types
WHERE lower(event_types."name") = lower(events."type");

UPDATE events
SET event_type_id = (SELECT id FROM event_types WHERE is_default)
WHERE event_type_id IS NULL;

ALTER TABLE events
    ALTER COLUMN event_type_id SET NOT NULL,
    DROP COLUMN "type",
    ADD CONSTRAINT fk_events_event_type_id__id FOREIGN KEY (event_type_id) REFERENCES event_types (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

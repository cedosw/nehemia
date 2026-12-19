CREATE TABLE IF NOT EXISTS availability_requests
(
    id                 uuid PRIMARY KEY,
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    area_id            uuid                                NOT NULL,
    title              VARCHAR(255)                        NOT NULL,
    deadline           TIMESTAMP                           NOT NULL,
    created_by_user_id uuid                                NULL,
    closed_at          TIMESTAMP                           NULL,
    CONSTRAINT fk_availability_requests_area_id__id FOREIGN KEY (area_id) REFERENCES areas (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_availability_requests_created_by_user_id__id FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS availability_request_events
(
    request_id uuid NOT NULL,
    event_id   uuid NOT NULL,
    CONSTRAINT pk_availability_request_events PRIMARY KEY (request_id, event_id),
    CONSTRAINT fk_availability_request_events_request_id__id FOREIGN KEY (request_id) REFERENCES availability_requests (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_availability_request_events_event_id__id FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS availabilities
(
    person_id uuid        NOT NULL,
    event_id  uuid        NOT NULL,
    answer    VARCHAR(20) NOT NULL,
    "comment" TEXT        NULL,
    CONSTRAINT pk_availabilities PRIMARY KEY (person_id, event_id),
    CONSTRAINT fk_availabilities_person_id__id FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_availabilities_event_id__id FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS availability_request_comments
(
    request_id uuid  NOT NULL,
    person_id  uuid  NOT NULL,
    "comment"  TEXT  NOT NULL,
    CONSTRAINT pk_availability_request_comments PRIMARY KEY (request_id, person_id),
    CONSTRAINT fk_availability_request_comments_request_id__id FOREIGN KEY (request_id) REFERENCES availability_requests (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_availability_request_comments_person_id__id FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

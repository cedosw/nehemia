CREATE TABLE IF NOT EXISTS addresses
(
    id           uuid PRIMARY KEY,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    street       VARCHAR(255)                        NOT NULL,
    street_no    VARCHAR(20)                         NOT NULL,
    zip_code     VARCHAR(20)                         NOT NULL,
    city         VARCHAR(100)                        NOT NULL,
    country_code VARCHAR(10)                         NOT NULL
);

CREATE TABLE IF NOT EXISTS persons
(
    id              uuid PRIMARY KEY,
    created_at      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status          VARCHAR(20) DEFAULT 'ACTIVE'          NOT NULL,
    is_member       BOOLEAN                               NOT NULL,
    gender          VARCHAR(10)                           NOT NULL,
    title           VARCHAR(20)                           NULL,
    first_name      VARCHAR(100)                          NOT NULL,
    last_name       VARCHAR(100)                          NOT NULL,
    birthdate       DATE                                  NULL,
    email_addresses JSONB                                 NOT NULL,
    phone_numbers   JSONB                                 NOT NULL,
    "attributes"    JSONB                                 NOT NULL,
    address_id      uuid                                  NOT NULL,
    CONSTRAINT fk_persons_address_id__id FOREIGN KEY (address_id) REFERENCES addresses (id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS users
(
    id          uuid PRIMARY KEY,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    keycloak_id uuid                                NOT NULL,
    person_id   uuid                                NOT NULL,
    email       VARCHAR(255)                        NOT NULL,
    status      VARCHAR(20)                         NOT NULL,
    CONSTRAINT fk_users_person_id__id FOREIGN KEY (person_id) REFERENCES persons (id) ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS roles
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "role"     VARCHAR(255)                        NOT NULL,
    category   VARCHAR(255)                        NOT NULL
);

CREATE TABLE IF NOT EXISTS user_roles
(
    person_id uuid,
    role_id   uuid,
    CONSTRAINT pk_user_roles PRIMARY KEY (person_id, role_id),
    CONSTRAINT fk_user_roles_person_id__id FOREIGN KEY (person_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_user_roles_role_id__id FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS events
(
    id          uuid PRIMARY KEY,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "type"      VARCHAR(50)                         NOT NULL,
    start_time  TIMESTAMP                           NOT NULL,
    end_time    TIMESTAMP                           NOT NULL,
    "name"      VARCHAR(100)                        NULL,
    "location"  VARCHAR(100)                        NULL,
    description TEXT                                NULL,
    "sequence"  JSONB                               NULL
);

CREATE TABLE IF NOT EXISTS event_assignements
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP NOT NULL,
    event_id   uuid                                  NOT NULL,
    user_id    uuid                                  NOT NULL,
    role_id    uuid                                  NOT NULL,
    status     VARCHAR(20) DEFAULT 'UNCONFIRMED'     NOT NULL,
    CONSTRAINT fk_event_assignements_event_id__id FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_event_assignements_user_id__id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_event_assignements_role_id__id FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS songs
(
    id            uuid PRIMARY KEY,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    ccli_number   VARCHAR(50)                         NULL,
    title         VARCHAR(100)                        NOT NULL,
    author        VARCHAR(255)                        NULL,
    original_key  VARCHAR(5)                          NOT NULL,
    search_vector tsvector                            NULL
);

CREATE TABLE IF NOT EXISTS song_assets
(
    id           uuid PRIMARY KEY,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    song_id      uuid                                NOT NULL,
    asset_type   VARCHAR(20)                         NOT NULL,
    "version"    INT                                 NOT NULL,
    storage_path VARCHAR(255)                        NOT NULL,
    metadata     JSONB                               NOT NULL,
    CONSTRAINT fk_song_assets_song_id__id FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS omr_jobs
(
    id         uuid PRIMARY KEY,
    created_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP NOT NULL,
    song_id    uuid                                  NOT NULL,
    asset_id   uuid                                  NOT NULL,
    status     VARCHAR(20) DEFAULT 'PENDING'         NOT NULL,
    attempts   INT         DEFAULT 0                 NOT NULL,
    last_error TEXT                                  NULL,
    "lockedAt" TIMESTAMP                             NULL,
    "lockedBy" uuid                                  NULL,
    CONSTRAINT fk_omr_jobs_song_id__id FOREIGN KEY (song_id) REFERENCES songs (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_omr_jobs_asset_id__id FOREIGN KEY (asset_id) REFERENCES song_assets (id) ON DELETE CASCADE ON UPDATE RESTRICT
);

CREATE TABLE IF NOT EXISTS media_assets
(
    id           uuid PRIMARY KEY,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    storage_path VARCHAR(255)                        NOT NULL,
    file_name    VARCHAR(255)                        NOT NULL,
    mime_type    VARCHAR(100)                        NOT NULL,
    file_size    BIGINT                              NOT NULL,
    folder       VARCHAR(255)                        NULL,
    tags         JSONB                               NOT NULL
)
ALTER TABLE areas RENAME TO ministries;
ALTER INDEX areas_pkey RENAME TO ministries_pkey;
ALTER TABLE ministries RENAME CONSTRAINT areas_name_unique TO ministries_name_unique;

ALTER TABLE roles RENAME COLUMN area_id TO ministry_id;
ALTER TABLE roles RENAME CONSTRAINT fk_roles_area_id__id TO fk_roles_ministry_id__id;
ALTER TABLE roles RENAME CONSTRAINT roles_area_id_name_unique TO roles_ministry_id_name_unique;

ALTER TABLE planning_permissions RENAME COLUMN area_id TO ministry_id;
ALTER TABLE planning_permissions RENAME CONSTRAINT fk_planning_permissions_area_id__id TO fk_planning_permissions_ministry_id__id;
ALTER TABLE planning_permissions RENAME CONSTRAINT planning_permissions_user_id_area_id_unique TO planning_permissions_user_id_ministry_id_unique;

ALTER TABLE availability_requests RENAME COLUMN area_id TO ministry_id;
ALTER TABLE availability_requests RENAME CONSTRAINT fk_availability_requests_area_id__id TO fk_availability_requests_ministry_id__id;

--liquibase formatted sql

--changeset grimorio:015-usuario-apoiador
alter table usuario add column if not exists apoiador boolean default false not null;

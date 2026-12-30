--liquibase formatted sql

--changeset grimorio:020-account-language
alter table usuario add column if not exists idioma varchar(5);

--changeset grimorio:020-account-time-zone
alter table usuario add column if not exists fuso varchar(60);

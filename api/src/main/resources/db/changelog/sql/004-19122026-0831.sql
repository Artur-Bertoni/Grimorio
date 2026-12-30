--liquibase formatted sql

--changeset grimorio:004-usuario-duas-etapas
alter table usuario add column if not exists totp_segredo varchar(64);
alter table usuario add column if not exists totp_passo bigint;

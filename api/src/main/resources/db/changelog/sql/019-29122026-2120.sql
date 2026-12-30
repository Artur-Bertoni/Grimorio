--liquibase formatted sql

--changeset grimorio:019-usuario-festa-avisada
alter table usuario add column if not exists festa_avisada varchar(24);

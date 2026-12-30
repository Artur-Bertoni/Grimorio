--liquibase formatted sql

--changeset grimorio:021-no-hour-notice
alter table encontro drop column if exists aviso_hora;

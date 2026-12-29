--liquibase formatted sql

--changeset grimorio:012-usuario-notificacoes
alter table usuario add column if not exists notificacoes_fora varchar(400) default '' not null;

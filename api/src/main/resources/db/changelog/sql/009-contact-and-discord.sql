--liquibase formatted sql

--changeset grimorio:009-usuario-contato
alter table usuario add column if not exists telefone varchar(20);
alter table usuario add column if not exists discord_id varchar(32);
alter table usuario add column if not exists discord_nome varchar(64);
alter table usuario add column if not exists sem_senha boolean default false not null;

--changeset grimorio:009-usuario-discord-unico
create unique index if not exists uk_usuario_discord on usuario (discord_id);

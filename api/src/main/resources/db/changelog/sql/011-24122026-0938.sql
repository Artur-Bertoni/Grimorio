--liquibase formatted sql

--changeset grimorio:011-usuario-exibicao
alter table usuario add column if not exists mostra_whatsapp boolean default true not null;
alter table usuario add column if not exists mostra_discord boolean default true not null;
alter table usuario add column if not exists mostra_google boolean default false not null;
alter table usuario add column if not exists google_email varchar(254);
alter table usuario add column if not exists perfil_tema varchar(40);

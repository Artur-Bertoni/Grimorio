--liquibase formatted sql

--changeset grimorio:010-usuario-google
alter table usuario add column if not exists google_id varchar(64);
alter table usuario add column if not exists google_nome varchar(100);

--changeset grimorio:010-usuario-google-unico
create unique index if not exists uk_usuario_google on usuario (google_id);

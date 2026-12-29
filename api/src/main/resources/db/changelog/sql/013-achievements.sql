--liquibase formatted sql

--changeset grimorio:013-conquista-conta
create table if not exists conquista_conta (
    usuario_id bigint not null primary key,
    insignias varchar(100) default '' not null,
    esconde boolean default false not null,
    niveis varchar(400) default '' not null,
    avisados varchar(400) default '' not null
);

--changeset grimorio:013-rolagem-usuario
create index if not exists ix_rolagem_usuario on rolagem (usuario_id);

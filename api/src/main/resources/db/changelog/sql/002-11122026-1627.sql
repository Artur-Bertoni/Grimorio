--liquibase formatted sql

--changeset grimorio:002-campanha-acessada-em
alter table campanha add column if not exists acessada_em timestamp(6) with time zone;

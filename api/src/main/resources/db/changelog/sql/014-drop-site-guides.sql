--liquibase formatted sql

--changeset grimorio:014-drop-site-guides
drop table if exists guia;

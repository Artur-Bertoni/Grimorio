--liquibase formatted sql

--changeset grimorio:007-config-apaga-textos
delete from config where chave like 'texto.%';

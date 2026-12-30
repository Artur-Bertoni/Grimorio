--liquibase formatted sql

--changeset grimorio:005-totp-segredo-cifrado-postgres dbms:postgresql
alter table usuario alter column totp_segredo type varchar(200);

--changeset grimorio:005-totp-segredo-cifrado-h2 dbms:h2
alter table usuario alter column totp_segredo set data type varchar(200);

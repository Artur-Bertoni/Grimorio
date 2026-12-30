--liquibase formatted sql

--changeset grimorio:016-mensagem-chat-texto-maior
alter table mensagem_chat alter column texto set data type varchar(16000);

--changeset grimorio:016-mensagem-grupo-texto-maior
alter table mensagem_grupo alter column texto set data type varchar(16000);

--changeset grimorio:016-amizade-nota
alter table amizade add column if not exists nota varchar(300);

--changeset grimorio:016-campanha-tema-publico
alter table campanha add column if not exists tema_publico varchar(40);

--changeset grimorio:016-mensagem-chat-campanha
alter table mensagem_chat add column if not exists campanha_id bigint;

--changeset grimorio:016-mensagem-chat-campanha-indice
create index if not exists ix_chat_convite on mensagem_chat (para_id, campanha_id);

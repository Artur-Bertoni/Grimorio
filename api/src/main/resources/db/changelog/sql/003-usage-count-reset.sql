--liquibase formatted sql

--changeset grimorio:003-metrica-apaga-aberturas
delete from metrica
where not exists (select 1 from metrica p where p.evento = 'pessoas')
   or dia < (select min(p.dia) from metrica p where p.evento = 'pessoas');

# Guias (`/guias`)

Páginas públicas de conteúdo para a busca: quem procura "como preparar uma sessão de RPG" cai num
guia, e o guia termina convidando a criar a conta. Não usam a api: o Caddy monta cada página na hora.

## Escrever um guia

1. Crie `web/site/guias/textos/{nome}.md`. O nome do arquivo é o endereço (`/guias/{nome}`): só
   letras minúsculas sem acento, números e hífen, de preferência as palavras que a pessoa digitaria
   na busca (`como-preparar-uma-sessao-de-rpg`).
2. Comece pelo cabeçalho (datas entre aspas, no formato `AAAA-MM-DD`):

   ```markdown
   ---
   titulo: "Como preparar uma sessão de RPG sem passar a semana nisso"
   descricao: "Uma ou duas frases: é o texto que aparece embaixo do título no Google (até uns 155 caracteres)."
   publicado: "2026-12-02"
   atualizado: "2026-12-02"
   rascunho: true
   ---
   ```

3. Escreva em Markdown: `##` para as seções (o título do cabeçalho já é o `h1`), listas, **negrito**,
   tabelas, `>` para destaque. Feche com uma seção "Fazendo isso no Grimório", curta e sem prometer o
   que o app não faz.
4. Com `rascunho: true` o guia só abre na sua máquina (`docker compose up web`, que liga
   `GUIAS_RASCUNHOS`): em produção ele dá 404 e fica fora da lista e do sitemap. Para publicar, tire a
   linha e faça o push. Mudou o texto depois? Atualize `atualizado`, que vai para o sitemap.

Ele entra sozinho em `/guias/`, nos três primeiros da página inicial, em "Outros guias" dos demais e
no `sitemap.xml`. A lista segue a ordem alfabética do nome do arquivo.

## O que faz um guia aparecer na busca

- Responder de verdade a uma pergunta que as pessoas fazem, melhor que as páginas que já aparecem
  para ela. Procure a frase no Google antes e veja o que falta nas respostas de lá.
- Experiência própria: exemplos de mesas que você mestrou valem mais que texto genérico.
- Valer para qualquer sistema (o Grimório é agnóstico). Citar um sistema como exemplo pode; regra ou
  texto copiado de livro, não.
- Um guia por pergunta. Dois guias sobre o mesmo assunto disputam a mesma busca.
- Depois de publicar, peça a indexação no Search Console (Inspeção de URL › Solicitar indexação).

## Como funciona

- `web/Caddyfile`: `/guias/{nome}` é reescrito para `guias/_guia.html`, e `guias/textos/*` e `partes/*`
  dão 404 pelo endereço.
- `guias/_guia.html` lê o nome do endereço original, confere o arquivo e o rascunho (senão
  `httpError 404`), e monta o artigo com `splitFrontMatter` e `markdown`, mais o canonical e o dado
  estruturado (`Article` e `BreadcrumbList`). O texto do cabeçalho passa por `html` (o modelo do Caddy
  não escapa sozinho) e, no JSON-LD, por `toJson`.
- `partes/topo.html`, `partes/rodape.html` e `partes/lista-guias.html` são comuns à página inicial e aos
  guias; o visual está em `public/site.css`.

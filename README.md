# OHY Luka — Learning Roadmap

Site estático, sem dependências, backend ou credenciais. Dados de 23/12/2026 extraídos dos relatos experimentais, não auditados independentemente. Não contém pesos, datasets, IDs privados ou links de checkpoints.

## GitHub Pages
1. Crie um repositório dedicado ao roadmap (não publique o repositório privado de treinamento).
2. Coloque index.html, style.css, app.js, roadmap.json e .nojekyll na raiz da branch main (ou em docs/).
3. Em Settings → Pages, selecione Deploy from a branch, main e / (root) (ou /docs).
4. Acesse a URL fornecida pelo GitHub. Todos os caminhos são relativos.

## Atualizações
Substitua roadmap.json, preserve schemaVersion = 1 e atualize updated e source. Use correct/total para representar resultados reais, ou result: null quando não houver medida. Mantenha o checkpoint, contexto e conjunto de avaliação. Não misture linhagens, nem atribua 0% a assuntos não avaliados. Importar pelo botão Dados JSON é uma prévia local; exportar baixa o JSON atualizado para publicação. Não inclua informações privadas nos campos textuais.

## Estados
não avaliado; em treinamento; em validação; validado no especialista; consolidado; regressão.
Consolidado requer evidência em um modelo comum, não apenas um especialista histórico.

## Teste local
Execute na pasta `python3 -m http.server 8080` e abra http://localhost:8080.

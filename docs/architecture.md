# Arquitetura

Astro gera dez páginas estáticas (nove rotas de produto/conteúdo e uma página 404). React é carregado apenas nas páginas de ferramentas. Não existe backend, API HTTP de documentos ou banco de dados.

## Fluxo

Entrada textual → checagem estrutural SAX em worker → DOM XML inerte → política positiva → DOMPurify → nova análise XML → estado seguro → iframe sandbox.

O worker compartilha tipos com o controlador. Cada pedido tem `id`, `revision`, `kind`, `code` e perfil opcional. Só a revisão atual pode alterar a interface. Cancelamento e timeout terminam o worker; a próxima operação cria outro. O SAX recusa DTDs, entidades, profundidade, quantidade de elementos e tamanho antes do uso do DOM.

DOMPurify requer DOM e roda na thread principal, depois dos limites estruturais. Seu resultado é novamente analisado como XML. O SVGO roda exclusivamente no worker e seu resultado volta pelo sanitizador. Exportações repetem validação e sanitização.

## Estado

O original importado é imutável e separado do histórico. `history.present` pode conter código inválido; `valid` representa o último documento seguro. `validDraft` bloqueia ações quando há erro ou processamento. `candidate` é a otimização ainda não aplicada. O histórico guarda código, incluindo rascunhos inválidos, para desfazer/ refazer sem um segundo histórico do CodeMirror. IDs de seleção usam caminhos de índices na árvore e não são inseridos no SVG.

Alterações nas propriedades partem da versão sanitizada. Isso é intencional: conteúdo incompatível continua disponível no original, mas não é reintroduzido no fluxo seguro. Métricas distinguem tamanho importado, tamanho sanitizado do original e tamanho do resultado atual. A economia da otimização compara a versão válida atual ao candidato.

## Offline e atualização

O build calcula um hash dos arquivos e escreve um service worker com uma lista explícita de recursos do aplicativo. Nenhum documento entra nessa lista. A primeira instalação armazena o editor, módulos e worker completos. Uma atualização fica aguardando até o usuário pedir sua ativação e confirmar o recarregamento. Não há recarga automática enquanto se edita.

## Estilos

Tokens em CSS global e CSS Module do editor; fonte de sistema, sem CDN. Desktop usa painéis ajustáveis; telas de até 800px usam abas. O tema é a única preferência persistente.

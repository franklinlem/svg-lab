# Segurança e modelo de ameaças

Todo SVG é conteúdo não confiável. A política é restritiva e pode remover recursos legítimos incompatíveis com o MVP.

## Camadas

1. Validação de tamanho e extensão na importação; XML e namespace validados na estrutura.
2. Parser SAX no worker, com interrupção em cinco segundos e limites de 10 mil elementos e 64 níveis. DTDs e entidades são rejeitados.
3. Análise em documento XML inerte, sem inserção no DOM da página. Lista positiva de elementos e atributos; bloqueio de URLs externas, protocolos, CSS não suportado e namespaces estrangeiros.
4. DOMPurify configurado para os mesmos elementos e atributos, seguido de análise XML.
5. Preview em `iframe sandbox=""`, sem `allow-scripts`, `allow-same-origin`, navegação, formulários ou downloads. O documento interno tem CSP `default-src 'none'`; apenas os estilos locais de apresentação são habilitados. Conteúdo original nunca entra diretamente nesse iframe.
6. Sanitização repetida após otimização e antes da exportação.

DOMPurify não substitui a política de URLs/CSS. URL de pintura só aponta a gradiente existente no próprio documento; clip-path só aponta a recorte local. Imagens, links, `use`, filtros, animações e fontes remotas não são aceitos. Não há `dangerouslySetInnerHTML` de SVG na interface principal.

## Limites

O timeout aplica-se ao worker, não permite interromper DOMPurify já em execução na thread principal. O limite prévio de tamanho e estrutura reduz esse risco. Não se promete disponibilidade absoluta para qualquer desenho adversarial; renderização vetorial pode consumir recursos, mesmo com poucos elementos. O MVP limita recortes recursivos e mantém a política pequena.

Mensagens e atributos na interface são renderizados como texto pelo React. Exemplos de ataques ficam nos testes; não são enviados a serviços externos. Não existe telemetria de documentos.

## Exportação

Somente a versão segura pode ser exportada. O original fica na memória para restauração e é sanitizado de novo ao retornar ao fluxo. MIME do download: `image/svg+xml;charset=utf-8`. Object URLs são revogadas após uso. Clipboard pode falhar por permissão ou contexto inseguro, e essa falha é exibida sem apagar o documento.

## Hospedagem

O `.htaccess` inclui CSP da aplicação, `nosniff`, política de referenciador e bloqueio de permissões desnecessárias. A CSP do preview é independente e mais restrita. O site precisa de HTTPS para service workers e clipboard. Scripts inline próprios são usados pelo Astro e pelo bootstrap de tema; conteúdo SVG não é executado nesse contexto.

# Publicação na Hostinger

Destino: `https://svg.franklem.com`. Não exige VPS, servidor físico, Node.js remoto, banco ou variáveis secretas da aplicação.

## Build

Use Node 24 e npm 11. Execute lint, check, testes unitários e E2E antes de `npm run build`. A CI disponibiliza `svg-lab-hostinger` como artefato, incluindo arquivos ocultos.

## Primeira publicação

1. No painel Hostinger, criar o subdomínio `svg.franklem.com` com diretório exclusivo, separado de outros sites.
2. Configurar o registro DNS para a hospedagem e ativar HTTPS para o subdomínio. Não substituir registros de outros serviços.
3. Fazer backup de qualquer conteúdo já existente nesse diretório.
4. Enviar todo o conteúdo de `dist/`, incluindo `.htaccess`, `_astro`, ícones e `sw.js`. O arquivo `index.html` deve ficar diretamente na raiz do subdomínio.
5. Confirmar que o painel força HTTPS e que as URLs com barra final abrem seus `index.html` sem reescrita de SPA.
6. Verificar a página 404, MIME de módulos JS, manifest, CSP e `Cache-Control: no-cache` em HTML e service worker.

Credenciais de painel/DNS nunca devem ser commitadas. O envio inicial é manual pelo gerenciador de arquivos. Automatização por FTP/SSH fica fora deste MVP.

## Homologação

Abrir `/editor-svg/`, importar um arquivo, editar um atributo, desfazer/refazer, otimizar, comparar e baixar. Verificar também celular, tema claro e escuro, guias e metadados. Esperar o cache terminar, desconectar a rede e repetir a otimização. Alterações do documento devem permanecer no dispositivo.

## Atualização e rollback

Manter o build anterior completo fora da raiz pública. Fazer upload dos novos recursos de `_astro` primeiro, páginas depois e `sw.js` por último. Não apagar imediatamente arquivos versionados antigos: sessões abertas podem ainda depender deles. Só limpar versões antigas após um período de retenção compatível com o uso offline.

Para rollback, restaurar o build anterior completo, inclusive `sw.js`. A atualização do service worker aparece ao usuário, que decide quando recarregar. O cache é versionado pelo conteúdo; não reutilizar manualmente uma versão com arquivos diferentes.

## GitHub

Repositório planejado: `franklinlem/svg-lab`, público. `main` estável, `develop` integração, branches curtas com PRs. O workflow de qualidade roda em pushes e PRs. Criar tag e release `v0.1.0` após a homologação em produção, sem simular marcos antigos ou afirmar que o deploy ocorreu antes de verificá-lo.

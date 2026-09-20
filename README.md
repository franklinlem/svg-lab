# SVG Lab

Editor e otimizador SVG em português brasileiro, 100% local. Astro + React + TypeScript, CodeMirror 6, DOMPurify e SVGO. Destino: **https://svg.franklem.com** (publicação depende da configuração da Hostinger).

## Desenvolvimento

Use **Node.js 24** (`nvm use`) e npm 11. Não é necessário Node.js na hospedagem.

```sh
npm ci
npm run dev
```

Abra http://localhost:4321. Comandos de validação:

```sh
npm run lint
npm run check
npm test
npx playwright install --with-deps chromium firefox
npm run test:e2e
npm run build
npm run preview
```

O build cria `dist/`, incluindo cache offline versionado. Envie **o conteúdo** dessa pasta para a raiz do subdomínio na Hostinger, incluindo `.htaccess`. Consulte [deploy](docs/deployment.md).

## Uso

1. Abra um `.svg` de até 5 MiB, arraste um arquivo para o editor ou use **Colar**.
2. Leia avisos; o preview renderiza uma cópia sanitizada e isolada.
3. Edite código ou selecione um elemento na estrutura/propriedades. Alterações de atributos são aplicadas ao sair do campo ou pressionar Enter.
4. Otimize com o perfil conservador ou agressivo e compare antes de aplicar.
5. Baixe ou copie o resultado seguro. Fechar a sessão descarta os documentos.

No desktop, redimensione os painéis arrastando as divisórias ou usando as setas quando elas estiverem focadas. No celular, alterne as abas. Zoom e ajuste à tela têm botões acessíveis; arraste a área de preview para mover. Ctrl/Cmd+Z e Ctrl/Cmd+Shift+Z funcionam no editor de código.

## Compatibilidade e segurança

Permitidos: `svg`, `g`, `defs`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `text`, `tspan`, `title`, `desc`, `linearGradient`, `radialGradient`, `stop`, `clipPath`.

Removidos: scripts, eventos, links, imagens, `foreignObject`, `use`, filtros, animações, folhas de estilo, atributos desconhecidos e referências externas. Estilos inline permitidos viram atributos. Referências locais de pintura só podem apontar para gradientes, e recortes para `clipPath`. Atributos e propriedades permitidos são definidos em `src/core/sanitizer.ts`.

DTD e entidades são rejeitados. Limites: 5 MiB, 10 mil elementos, profundidade 64, cinco segundos por tarefa de worker. O histórico tem até 100 operações ou 25 MiB, além do original separado.

SVGs dependentes de recursos removidos podem mudar de aparência. A comparação “original” também é sanitizada. A aplicação não promete equivalência entre renderizadores ou redução para todo arquivo. Fontes disponíveis no dispositivo afetam textos. Não há conversão de texto em paths.

O projeto não envia SVGs à rede, não usa analytics e não persiste documentos. Apenas tema e arquivos do aplicativo são armazenados. [Política técnica de segurança](docs/security.md).

## Documentação

- [Arquitetura](docs/architecture.md)
- [Publicação, HTTPS e rollback](docs/deployment.md)
- [Roadmap e estado da entrega](docs/roadmap.md)
- [Licenças de terceiros](docs/licenses.md)
- [Histórico de alterações](CHANGELOG.md)

Código sob licença [MIT](LICENSE). Dependências mantêm suas próprias licenças.

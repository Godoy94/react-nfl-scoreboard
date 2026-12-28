# NFL Scoreboard

Painel de **jogos e placares da NFL** desenvolvido em **React 19.3.1** e **TypeScript**, consumindo a **API pública da ESPN** — sem necessidade de chave de API ou credenciais.

![Captura de tela do NFL Scoreboard](docs/screenshot.png)

## Funcionalidades

- **Placar da semana** com logos, pontuação, retrospecto, estádio e transmissão.
- **Seletor de semana** (pré-temporada, temporada regular e playoffs) e **seletor de data**.
- **Filtro por status**: agendado, ao vivo ou encerrado, além de busca por time ou estádio.
- **Líderes da partida**, parciais por período, local e transmissão no painel de detalhes.
- **Franquias favoritas** salvas no `localStorage`, com filtro “Só favoritos”.
- **Estados completos**: carregamento, erro com nova tentativa e estados vazios.

## API Pública Consumida

- **ESPN NFL Scoreboard (sem chave)**: `https://site.web.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard`
- Parâmetros usados: `seasontype`, `week` e `dates`.

## Stack

- **React 19.3.1** + **TypeScript (strict)**
- **Vite 8.4.6**
- **ESLint** + **typescript-eslint**
- **Vitest 5.1.2** + **Testing Library** + **jsdom** (29 testes com `fetch` mockado)
- **GitHub Actions CI** em Node.js 22

## Estrutura de Pastas

```text
src/
├── components/      # GameCard, GameDetail, FavoritesPanel e estados
├── hooks/           # useScoreboard e useLocalStorage
├── services/        # Cliente HTTP da ESPN
├── types/           # Tipagens de jogos, times e semanas
├── utils/           # Filtros, datas e favoritos
├── test/            # Setup do Vitest
├── App.tsx          # Interface principal
└── main.tsx         # Ponto de entrada
```

## Como Executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run lint     # análise estática com ESLint
npm test         # testes unitários e de componente (Vitest)
npm run build    # build de produção
npm run preview  # serve o build de produção
```

## Licença

Projeto de portfólio. Dados fornecidos pela [ESPN](https://www.espn.com/nfl/). NFL é marca da National Football League.

import { Agent } from 'node:https';
import { defineConfig } from 'vite';
import catalog from '../game-library/web/catalog.json';

// Include only the card and entry receipt needed when the preview mirror lags Pages.
const pagesGames = catalog.games.filter(game =>
  game.playUrl === `https://ecojust.github.io/PlayLink/games/${game.id}/tv.html` &&
  game.kind === 'project')
  .map(({id, zh, en, category, kind, author, files, ...rest}) => ({
    id, zh, en, category, kind, author,
    files: files.filter(file => file.path === `web/${id}/tv.html`),
    versionCode: 'versionCode' in rest ? rest.versionCode : undefined,
    builtAt: 'builtAt' in rest ? rest.builtAt : undefined,
  }));
const pagesGroups = catalog.groups.filter(group => pagesGames.some(game => game.category === group.id));

export default defineConfig({
  clearScreen: false,
  define: {__PLAYLINK_BROWSER_GAMES__: JSON.stringify({games: pagesGames, groups: pagesGroups, localizedIds: catalog.games.map(game => game.id)})},
  server: {
    port: 1420, strictPort: true,
    proxy: {
      '^/game-library/web/catalog\\.json$': {
        target: 'https://apps.b14f.com',
        changeOrigin: true,
        agent: new Agent({ proxyEnv: process.env }),
      },
    },
  },
  build: { target: 'es2022', sourcemap: false },
});

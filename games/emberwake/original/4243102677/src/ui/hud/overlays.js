// Full-screen feedback layers under the HUD: the closing darkness vignette (outside every light
// at night), the pulsing red edge at low HP, a red flash on big hits, and the respawn countdown.
// The first frame of a run has nothing to compare against, so it never flashes.
import { PLAYER } from '../../config/balance.js';
import { el, textEl, watchClass, watchHidden, watchText } from '../dom.js';
import { isLow } from '../format.js';
import { t } from '../../i18n/index.js';

const HIT_SHARE = 0.02; // a single-frame HP loss above this share of max HP flashes the screen
const HIT_COOLDOWN = 0.25;

function createRespawn(parent) {
  const root = el('div', 'ew-respawn', parent);
  textEl('div', 'ew-respawn__title', t('你倒下了'), root);
  const setCount = watchText(el('div', 'ew-respawn__count', root));
  textEl('div', 'ew-respawn__sub', t('薪火将为你重燃生命 · 消耗 {fuel} 燃料', { fuel: PLAYER.respawnFuelCost }), root);
  const setHidden = watchHidden(root);
  return (player) => {
    setHidden(player.alive);
    if (!player.alive) setCount(String(Math.ceil(player.respawnIn)));
  };
}

export function createOverlays(parent) {
  const root = el('div', 'ew-fx', parent);
  const dark = el('div', 'ew-fx__dark', root);
  const whisper = textEl('div', 'ew-fx__whisper', t('黑暗中，有什么在靠近'), dark);
  textEl('span', 'ew-fx__trail', '……', whisper);
  const low = el('div', 'ew-fx__low', root);
  const hurt = el('div', 'ew-fx__hurt', root);
  const setDark = watchClass(dark, 'is-on');
  const setLow = watchClass(low, 'is-on');
  const setRespawn = createRespawn(root);
  let lastHp = 0;
  let settled = false;
  let cooldown = 0;

  return {
    update(state, dt) {
      const { player } = state;
      setDark(player.alive && player.inDarkness);
      setLow(player.alive && isLow('hp', player.hp, player.maxHp));
      setRespawn(player);

      cooldown -= dt;
      const drop = settled ? lastHp - player.hp : 0;
      lastHp = player.hp;
      settled = true;
      if (drop > player.maxHp * HIT_SHARE && cooldown <= 0) {
        cooldown = HIT_COOLDOWN;
        const peak = Math.min(0.85, 0.3 + (drop / player.maxHp) * 4);
        hurt.animate([{ opacity: peak }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      }
    },
    reset() {
      settled = false;
    },
  };
}

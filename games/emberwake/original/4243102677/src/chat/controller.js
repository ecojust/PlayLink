// The hero chat (§5.5): the log the panel shows, the one DeepSeek request at a time, and the orders the
// replies and the quick buttons give. A failed request is caught here: warned once (the operation,
// status and error code, and the browser's own error when no response came; never the key or anyone's
// words) and shown in the log in the page's language.
import { chat, DeepSeekError } from './deepseek.js';
import { buildMessages, parseReply, remember } from './prompt.js';
import { QUICK_ORDERS, applyOrders } from './orders.js';
import { t } from '../i18n/index.js';

const LOG_LIMIT = 60; // lines kept
const NO_KEY = t('还没有填写 DeepSeek 密钥，填写后才能和英雄对话；快捷命令不需要密钥');

export class HeroChat {
  // keys: the key store (key-store.js). onSpeak(type, text): a hero answered. fetch: for tests.
  constructor({ sim, keys, onSpeak, fetch }) {
    this.sim = sim;
    this.keys = keys;
    this.onSpeak = onSpeak;
    this.fetch = fetch;
    // { id, kind: 'player' | 'hero' | 'system', to? ('all' | type), hero? (type), text, tone? ('ok' | 'error') }
    this.lines = [];
    this.nextId = 1;
    this.version = 0; // bumps with every line, so the panel redraws the log only then
    this.history = []; // messages replayed to DeepSeek (prompt.js remember)
    this.request = null; // the AbortController of the request in flight
  }

  view() {
    return { lines: this.lines, version: this.version, busy: this.request !== null, hasKey: this.keys.get() !== '' };
  }

  // Who a line to `to` ('all' or a hero type) is for: the heroes standing, or that one.
  recipients(to) {
    if (to !== 'all') return [to];
    const types = [];
    for (const hero of this.sim.world.heroes.values()) if (hero.state === 'active') types.push(hero.type);
    return types;
  }

  push(line) {
    this.lines.push({ id: this.nextId++, ...line });
    if (this.lines.length > LOG_LIMIT) this.lines.shift();
    this.version++;
  }

  pushResults(results) {
    for (const r of results) this.push({ kind: 'system', text: r.text, tone: r.ok ? 'ok' : 'error' });
  }

  // The player says `text` to `to`: the heroes answer through DeepSeek and follow the orders in the
  // answer. mark: the chat's marked point { x, z }. Not while a request is in flight (view().busy).
  async say(text, to, mark) {
    const recipients = this.recipients(to);
    this.push({ kind: 'player', to, text });
    const key = this.keys.get();
    if (key === '') {
      this.push({ kind: 'system', text: NO_KEY, tone: 'error' });
      return;
    }
    const request = new AbortController();
    this.request = request;
    try {
      const messages = buildMessages(this.sim, { recipients, mark, text, history: this.history });
      const content = await chat({ key, messages, signal: request.signal, fetch: this.fetch });
      if (request.signal.aborted) throw new DeepSeekError(0, 'aborted', ''); // the answer came as the chat closed
      const reply = parseReply(content, recipients);
      this.history = remember(this.history, recipients, text, reply);
      for (const { hero, text: said } of reply.replies) {
        this.push({ kind: 'hero', hero, text: said });
        this.onSpeak(hero, said);
      }
      this.pushResults(applyOrders(this.sim, reply.orders, mark));
    } catch (err) {
      if (!(err instanceof DeepSeekError)) throw err;
      if (err.code === 'aborted') {
        this.push({ kind: 'system', text: t('对话被打断了') });
      } else {
        const { status, code, cause } = err;
        console.warn('hero-chat: DeepSeek request failed', cause === undefined ? { status, code } : { status, code, cause: String(cause) });
        this.push({ kind: 'system', text: err.userMessage, tone: 'error' });
      }
    } finally {
      if (this.request === request) this.request = null;
    }
  }

  // One of QUICK_ORDERS to `to`: no key, no request.
  quick(id, to, mark) {
    const { label, order } = QUICK_ORDERS[id];
    this.push({ kind: 'player', to, text: label });
    this.pushResults(applyOrders(this.sim, this.recipients(to).map((hero) => ({ hero, ...order })), mark));
  }

  // Cancels the request in flight, if any; its say() then logs the interruption.
  abort() {
    this.request?.abort();
  }

  // → the key store's result; the log says how it went.
  saveKey(raw) {
    const result = this.keys.save(raw);
    if (!result.ok) this.push({ kind: 'system', text: result.reason, tone: 'error' });
    else if (result.persisted) this.push({ kind: 'system', text: t('密钥已保存在这台设备的浏览器里'), tone: 'ok' });
    else this.push({ kind: 'system', text: t('这个浏览器不允许保存，密钥只能用到关闭页面为止'), tone: 'ok' });
    return result;
  }

  forgetKey() {
    this.keys.forget();
    this.push({ kind: 'system', text: t('已忘记密钥') });
  }
}

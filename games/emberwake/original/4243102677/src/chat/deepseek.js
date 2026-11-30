// The DeepSeek chat API, called straight from the browser with the player's own key (§5.5): one POST
// to the OpenAI-compatible chat completions endpoint in JSON mode. The key travels only in this
// request's Authorization header. Every failure throws a DeepSeekError whose userMessage is the
// line the chat log shows, in the page's language (empty for a request the player cancelled).
import { t } from '../i18n/index.js';

export const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';
export const DEEPSEEK_MODEL = 'deepseek-chat';
const MAX_TOKENS = 500;
const TEMPERATURE = 0.8;

const BUSY = t('DeepSeek 服务繁忙，请稍后再试');
const STATUS_MESSAGES = {
  400: t('请求格式有误，请再试一次'),
  401: t('DeepSeek 密钥无效，请检查后重新填写'),
  402: t('DeepSeek 账户余额不足，请去 DeepSeek 平台充值'),
  403: t('这个密钥没有调用权限'),
  404: t('找不到 DeepSeek 服务地址'),
  422: t('请求参数有误，请再试一次'),
  429: t('请求太频繁，请稍后再试'),
  500: BUSY,
  502: BUSY,
  503: BUSY,
};

// status: the HTTP status (or the one the error body names), 0 when no response came. code: the API's
// error code or type, or 'network' | 'aborted' | 'empty'. options.cause: the browser's own error when
// no response came ('network').
export class DeepSeekError extends Error {
  constructor(status, code, userMessage, options) {
    super(`DeepSeek request failed: ${status} ${code}`, options);
    this.name = 'DeepSeekError';
    this.status = status;
    this.code = code;
    this.userMessage = userMessage;
  }
}

// An answer with nothing the heroes say or do in it. status: the HTTP status it came with.
export const emptyAnswer = (status) => new DeepSeekError(status, 'empty', t('英雄没有回应，请再说一次'));

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// messages: [{ role, content }]. Resolves to the reply's content, a string the caller parses.
export async function chat({ key, messages, signal, fetch = globalThis.fetch }) {
  let res;
  let text;
  try {
    res = await fetch(DEEPSEEK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages,
        max_tokens: MAX_TOKENS,
        temperature: TEMPERATURE,
        response_format: { type: 'json_object' },
      }),
      signal,
    });
    text = await res.text();
  } catch (err) {
    if (signal?.aborted) throw new DeepSeekError(0, 'aborted', '');
    throw new DeepSeekError(0, 'network', t('无法连接 DeepSeek，请检查网络'), { cause: err });
  }
  // The body names an error even under HTTP 200, and its numeric code beats the status line.
  const data = parseJson(text);
  const error = data?.error;
  if (!res.ok || error) {
    const named = Number(error?.code);
    const status = Number.isInteger(named) && named >= 100 && named <= 599 ? named : res.status;
    throw new DeepSeekError(status, error?.code ?? error?.type ?? null, STATUS_MESSAGES[status] ?? t('请求失败（{status}）', { status }));
  }
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || content.trim() === '') throw emptyAnswer(res.status);
  return content;
}

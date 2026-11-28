import type {MarketProgress} from './types';
import {t} from './i18n';

export function gameDownloadMeter():string {
  return `<progress aria-label="${t('下载进度')}"></progress><span></span>`;
}

export function updateGameDownloadMeter(element:HTMLElement, event:MarketProgress):void {
  element.hidden = event.stage !== 'downloading';
  if (element.hidden) return;

  const bar = element.querySelector('progress')!;
  const label = element.querySelector('span')!;
  const {downloaded, total} = event;
  const size = total || downloaded;
  const unit = size >= 1048576 ? 1048576 : size >= 1024 ? 1024 : 1;
  const suffix = unit === 1048576 ? 'MiB' : unit === 1024 ? 'KiB' : 'B';
  const format = (bytes:number) => (bytes / unit).toFixed(unit === 1 ? 0 : 1);
  if (total > 0) {
    bar.max = total;
    bar.value = downloaded;
    label.textContent = `${Math.floor(100 * downloaded / total)}% · ${format(downloaded)} / ${format(total)} ${suffix}`;
  } else {
    bar.removeAttribute('value');
    label.textContent = downloaded ? `${format(downloaded)} ${suffix}` : '';
  }
}

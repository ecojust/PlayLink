// Browser-only stand-in for the trusted Android prompt transport. It does not
// exercise Android callbacks; the native store and navigation have JVM tests.
export const gameOrigin = 'https://games.playlink.local';
export async function installNativeFixture(page, catalog, installed = []) {
  await page.addInitScript(({catalog, installed, gameOrigin}) => {
    if (window.top !== window) return;
    const fixture = window.NativeFixture = {commands:[], catalog, installed, autoPrepare:true, devices:[]};
    fixture.emit = event => window.PlayLinkMobile.nativeEvent(event);
    window.prompt = (message, transport) => {
      if (transport !== 'playlink-native') return null;
      const command = JSON.parse(message);
      fixture.commands.push(command);
      if (command.op === 'bootstrap' || command.op === 'refresh') queueMicrotask(() => {
        fixture.emit({type:'catalog', catalog:fixture.catalog, installed:fixture.installed});
        fixture.emit({type:'controllers', devices:fixture.devices});
      });
      if (command.op === 'prepare' && fixture.autoPrepare) queueMicrotask(() => fixture.emit({
        type:'prepared', id:command.id, requestId:command.requestId,
        url:`${gameOrigin}/${command.id}/web/${command.id}/tv.html`
      }));
      return 'ok';
    };
  }, {catalog, installed, gameOrigin});
}

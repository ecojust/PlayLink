// Nine independent PlayLink buttons; no auto-throttle and no synthesized key releases.
export const DRIVE = Object.freeze({UP:'gas',DOWN:'brake',LEFT:'left',RIGHT:'right',A:'drift',B:'nitro'});
export function drivingHeld(buttons) { return new Set(Object.entries(DRIVE).filter(([key])=>buttons[key]).map(([,action])=>action)); }
export function edges(buttons, previous) { return Object.fromEntries(Object.keys(buttons).map(key=>[key,!!buttons[key]&&!previous[key]])); }

// Menu navigation holds never become driving actions until those keys are released.
export function createMenuGate(){let wasMenu=true;const blocked=new Set();return(menu,held)=>{if(wasMenu&&!menu)for(const [key,on]of Object.entries(held))if(on)blocked.add(key);wasMenu=menu;const safe={...held};for(const key of blocked){if(!held[key])blocked.delete(key);else safe[key]=false;}return safe;};}


// Menu edges are sampled even while racing, so a held pause cannot resume again.
// The driving Input keeps the original analog axes and trigger values.
export function createPhysicalMenuReader() {
  let source = '', previous = {};
  return pads => {
    const pad = Array.from(pads || []).find(p => p?.connected && p.mapping === 'standard');
    const id = pad ? `${pad.index}:${pad.id}` : '';
    const b = i => !!pad?.buttons?.[i]?.pressed;
    const x = pad?.axes?.[0] || 0, y = pad?.axes?.[1] || 0;
    const held = { UP:b(12)||y<-.5, DOWN:b(13)||y>.5, LEFT:b(14)||x<-.5, RIGHT:b(15)||x>.5,
      A:b(0), B:b(1), X:b(2), Y:b(3), START:b(9) };
    const pressed = edges(held, source === id ? previous : held);
    source = id; previous = held;
    return pressed;
  };
}

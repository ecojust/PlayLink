import * as T from './vendor/three.module.min.js';

const limit=T.MathUtils.clamp;
const focus=new T.Vector3(), aim=new T.Vector3(), location=new T.Vector3();

export function createCameraRig(camera) {
  let previousMatch=null, previousMode='', previousPhase='', angle=0, rightX=1, rightZ=0;
  const anchor=new T.Vector3();
  function update(match,dt,mode) {
    const wide=mode==='wide'||(mode==='auto'&&match.twoPlayer);
    const cut=previousMatch!==match||previousMode!==mode||(match.phase==='inbound' && previousPhase!=='inbound');
    previousMatch=match; previousMode=mode; previousPhase=match.phase;
    const ball=match.ball;
    const player=match.players[match.controlled[0]] || match.players[ball.owner] || ball;
    const dir=match.attack[match.possession] || 1;
    const ease=cut ? 1 : 1-Math.exp(-dt*4.8);
    const aspect=Math.max(.52,camera.aspect);
    if (wide) {
      const distance=Math.max(1,1.70/aspect);
      focus.set(limit(ball.x*.22,-2.6,2.6),.65,limit(ball.z*.12,-.7,.7));
      if(cut) anchor.copy(focus); else anchor.lerp(focus,ease);
      camera.fov=38;
      location.set(anchor.x*.62-1.0,13.7*distance,23.6*distance+anchor.z);
      aim.set(anchor.x,anchor.y,anchor.z-.65);
    } else {
      const heading=dir>0 ? -.20 : Math.PI+.20;
      if(cut) angle=heading;
      else angle+=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle))*(1-Math.exp(-dt*3.5));
      const fx=Math.cos(angle), fz=Math.sin(angle), rx=-fz,rz=fx;
      const controlledHasBall=ball.owner===player.id;
      const gap=controlledHasBall?0:Math.hypot(ball.x-player.x,ball.z-player.z);
      const ballWeight=controlledHasBall ? .05 : .46;
      // A long pass or change of possession may leave the selected defender
      // a half court from the ball. Widen the shot to keep both in play.
      focus.set(player.x+(ball.x-player.x)*ballWeight,0,player.z+(ball.z-player.z)*ballWeight);
      if(cut) anchor.copy(focus); else anchor.lerp(focus,ease);
      const spread=limit(gap-3,0,21);
      const distance=(6.9+spread*.38)*Math.max(1,1.40/aspect);
      location.set(anchor.x-fx*distance+rx*.95,3.3+(distance-6.9)*.40+spread*.24,anchor.z-fz*distance+rz*.95);
      location.x=limit(location.x,-18.0,18.0);
      location.z=limit(location.z,-8.85,8.85);
      // Near the rim keep the glass in frame; in transition leave space for the next pass.
      const ahead=limit((12.425*dir-anchor.x)*dir*.7,.45,4.5);
      aim.set(anchor.x+fx*ahead,1.30,anchor.z+fz*ahead);
      camera.fov=48;
    }
    camera.position.copy(location); camera.lookAt(aim); camera.updateProjectionMatrix();
    const distance=Math.hypot(aim.x-location.x,aim.z-location.z);
    rightX=-(aim.z-location.z)/distance; rightZ=(aim.x-location.x)/distance;
  }
  function worldInput(frames) {
    return frames.map(f=>({...f,x:f.x*rightX-f.z*rightZ,z:f.x*rightZ+f.z*rightX}));
  }
  function arrow(direction) {
    if(Math.abs(rightX)>.65) return direction*rightX>0?'→':'←';
    return direction*rightZ>0?'↑':'↓';
  }
  return {update,worldInput,arrow};
}

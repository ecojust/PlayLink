// Retarget the CMU basketball takes by solving each two-link chain against its own
// athlete's segment lengths. Simulation owns the court coordinates and shot trajectory.
import * as T from './vendor/three.module.min.js';
import { courtMotions, sampleCourtMotion } from './court-mocap.js';

const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp, smooth=T.MathUtils.smoothstep;
const v=()=>new T.Vector3(), down=new T.Vector3(0,-1,0), identity=new T.Quaternion();
const direction=v(), bend=v(), mid=v(), upperDir=v(), lowerDir=v(), axis=v(), yAxis=v(), zAxis=v();
const parentInverse=new T.Quaternion(), upperQ=new T.Quaternion(), lowerQ=new T.Quaternion(), targetQ=new T.Quaternion();
const frame=new T.Matrix4(), footEuler=new T.Euler(), releaseBall=v(), origin=v(), target=v(), pole=v(), tip=v(), ankle=v(), toe=v(), hold=v();
const shooting = a=>a==='shoot'||a==='layup'||a==='dunk';

function frameRotation(boneDir,lateral,out) {
  yAxis.copy(boneDir).negate();
  zAxis.crossVectors(lateral,yAxis).normalize();
  frame.makeBasis(lateral,yAxis,zAxis);
  return out.setFromRotationMatrix(frame);
}

// Target, pole and origin share the body coordinate system. Pole chooses the side on
// which the elbow or knee folds; the bend plane controls axial twist as well.
function solve(upper,lower,first,second,base,goal,polePoint,parentQ,isArm,blend) {
  direction.subVectors(goal,base);
  const dist=clamp(direction.length(),Math.abs(first-second)+.002,first+second-.003);
  if(direction.lengthSq()<1e-8)direction.copy(down);
  else direction.normalize();
  bend.subVectors(polePoint,base).addScaledVector(direction,-bend.dot(direction));
  if(bend.lengthSq()<1e-6) {
    if(Math.abs(direction.z)>.90)bend.set(1,0,0);
    else bend.set(0,0,isArm?-1:1);
    bend.addScaledVector(direction,-bend.dot(direction));
  }
  bend.normalize();
  const along=(first*first-second*second+dist*dist)/(2*dist);
  mid.copy(base).addScaledVector(direction,along).addScaledVector(bend,Math.sqrt(Math.max(0,first*first-along*along)));
  upperDir.subVectors(mid,base).normalize();lowerDir.copy(base).addScaledVector(direction,dist).sub(mid).normalize();
  axis.crossVectors(upperDir,lowerDir).normalize().multiplyScalar(isArm?-1:1);
  frameRotation(upperDir,axis,upperQ);frameRotation(lowerDir,axis,lowerQ);
  parentInverse.copy(parentQ).invert();
  targetQ.multiplyQuaternions(parentInverse,upperQ);upper.quaternion.slerp(targetQ,blend);
  targetQ.multiplyQuaternions(parentInverse.copy(upperQ).invert(),lowerQ);lower.quaternion.slerp(targetQ,blend);
}

function neutral(r,p) {
  r.player.position.set(p.x,p.y,p.z);r.player.rotation.y=p.facing;
  r.pelvis.position.set(0,.095+r.legLength+r.shinLength-.017,0);
  r.pelvis.rotation.set(0,0,0);r.chest.rotation.set(.012,0,(p.id%2?.01:-.01));r.head.rotation.set(0,0,0);
  for(let i=0;i<2;i++) {
    const s=i?1:-1,{upper,fore,hand}=r.arms[i],{thigh,shin,foot}=r.legs[i];
    upper.rotation.set(-.11,0,s*.17);fore.rotation.set(-.31,0,0);hand.rotation.set(-.05,s*.12,0);
    thigh.rotation.set(-.13,0,s*.085);shin.rotation.set(.27,0,0);foot.rotation.set(-.14,0,0);
  }
  r.displayBall=null;
}

function floorBall(left,right,r,p,clip,phase,charging,inbound,mirrored) {
  // The incoming hand controls the lateral position. Between contacts the ball
  // departs the palm under gravity, reaches the floor, then rebounds into the catch.
  const dominant=mirrored?left:right, other=mirrored?right:left;
  r.displayBall=r.gripPoint;
  if(charging || inbound) {
    const radius=.132;
    r.gripPoint.copy(dominant).lerp(other,inbound?.5:.35);
    r.gripPoint.y+=inbound?.015:radius*.25;
    r.gripPoint.x+=Math.sin(r.face)*radius*.38;r.gripPoint.z+=Math.cos(r.face)*radius*.38;
    return;
  }
  let start=dominant, end=dominant, fraction, ground;
  if(clip==='cross') {
    const middle=courtMotions.cross.handPhases[1];
    if(phase<middle) {
      fraction=phase/middle;ground=courtMotions.cross.floorPhases[0]/middle;end=other;
    } else {
      fraction=(phase-middle)/(1-middle);ground=(courtMotions.cross.floorPhases[1]-middle)/(1-middle);start=other;
    }
  } else {
    // The highest wrist occurs just after the nominal start of this looping take.
    const contact=.13;fraction=(phase-contact+1)%1;
    ground=(courtMotions.dribbleForward.floorPhases[0]-contact+1)%1;
  }
  r.gripPoint.copy(start).lerp(end,smooth(fraction,0,1));
  const bounce=fraction<ground ? 1-(fraction/ground)**2 : 1-((1-fraction)/(1-ground))**2;
  const peak=Math.max(.62,r.gripPoint.y-.118);
  r.gripPoint.y=p.y+.132+Math.max(0,peak-p.y-.132)*bounce;
}

function palmPoint(hand,side,out) {
  out.set(-side*.018,-.087,.014);return hand.localToWorld(out);
}

export function animateBasketball(r,p,m,dt) {
  if(!m.phase) {neutral(r,p);return;} // roster studio
  const first=r.face===null, has=m.ball.owner===p.id, charging=m.charging===p.id;
  const inbound=m.phase==='inbound' && has, act=p.action, speed=Math.hypot(p.vx,p.vz);
  const run=clamp(speed/4.0,0,1), distance=Math.hypot(p.x-m.ball.x,p.z-m.ball.z);
  const guarding=act==='guard'||act==='steal'||(m.possession!==p.team && distance<4.35 && speed<3.4);
  let facing=p.facing;
  const receiving=m.ball.mode==='pass' && m.ball.flight?.toId===p.id;
  const offBallReady=!has&&m.possession===p.team&&!shooting(act)&&(speed<1.25||receiving);
  if((guarding||offBallReady)&&distance>.12)facing=Math.atan2(m.ball.x-p.x,m.ball.z-p.z);
  if(charging&&m.attack)facing=Math.atan2(12.425*m.attack[p.team]-p.x,-p.z);
  if(first)r.face=facing;
  r.face+=Math.atan2(Math.sin(facing-r.face),Math.cos(facing-r.face))*(1-Math.exp(-dt*13));
  r.player.position.set(p.x,Math.max(0,p.y),p.z);r.player.rotation.y=r.face;
  const mirror=has&&r.profile.key==='harden'||shooting(act)&&r.profile.key==='harden';
  const flip=mirror?-1:1, time=m.elapsed||0;
  r.motionPhase??=p.id*.137;
  r.motionPhase+=dt*(.78+.16*speed)/courtMotions.dribbleForward.duration;
  let clip='dribbleForward',phase=r.motionPhase%1;
  if(charging||inbound||shooting(act)) {
    clip='shoot';
    if(inbound)phase=.035;
    else if(charging)phase=.04+.63*smooth(m.charge,0,.78);
    else phase=mix(courtMotions.shoot.releasePhase,1,smooth(1-p.actionTime/(act==='dunk'?.72:.59),0,1));
  } else if(act==='cross'||act==='stepback') {
    clip='cross';phase=clamp(1-p.actionTime/(act==='cross'?.42:.37),0,1);
  } else if(guarding) {
    clip='sideStep';phase=r.motionPhase%1;
  }
  r.capture??={};r.opposite??={};
  const pose=sampleCourtMotion(clip,phase,r.capture);
  const free=(!has&&clip==='dribbleForward')?sampleCourtMotion(clip,(phase+.5)%1,r.opposite):pose;
  // Remove the recorded jump's vertical translation; the match supplies the physical jump.
  const floor=Math.max(0,Math.min(pose.leftAnkle[1],pose.rightAnkle[1])-.091);
  const L=(r.legLength+r.shinLength)/.915;
  const stationary=1-run;
  const low=(guarding?.132:has&&!charging?.155:.067)*stationary;
  const hipHeight=(pose.pelvis[1]-floor)*.83*L-low;
  r.pelvis.position.set(0,clamp(hipHeight,.62,.095+r.legLength+r.shinLength-.01),guarding?-.068:-.025);
  const spine=pose.neck, hips=pose.pelvis, measuredTilt=Math.atan2(spine[2]-hips[2],spine[1]-hips[1]);
  const pitch=clamp(measuredTilt+(guarding?.16:charging?.06:has?.22+run*.05:.12+run*.07),-.10,.57);
  const shoulderTurn=Math.atan2(-(pose.leftShoulder[2]-pose.rightShoulder[2]),pose.leftShoulder[0]-pose.rightShoulder[0]);
  const roll=clamp(-Math.atan2((spine[0]-hips[0])*flip,spine[1]-hips[1]),-.28,.28);
  const blend=first?1:1-Math.exp(-dt*24);
  r.chest.rotation.set(pitch,shoulderTurn*flip,roll,'YXZ');
  r.head.rotation.set(-pitch*.69,clamp(Math.atan2(pose.headForward[0]*flip,pose.headForward[2]),-.50,.50),-roll*.66,'YXZ');
  const cos=Math.cos(r.face),sin=Math.sin(r.face), across=cos*p.vx-sin*p.vz;
  for(let i=0;i<2;i++) {
    const s=i?1:-1, field=(s*flip>0?'left':'right'),a=r.arms[i],l=r.legs[i];
    const ah=pose[field+'Ankle'],kn=pose[field+'Knee'],ft=pose[field+'Toe'];
    const stance=guarding?.30:has?.24:.17;
    const stagger=s*(guarding?.105:has?.18:.072);
    ankle.set(mix(s*stance,ah[0]*flip*L,run*.89)*(guarding?1.07:1),
      .096+Math.max(0,ah[1]-floor-.097)*run*.91,
      mix(stagger,ah[2]*L,run)+r.pelvis.position.z);
    // Anticipate a lateral cut with the outside foot; stationary handlers stay in a split stance.
    if(guarding)ankle.x+=clamp(across*.026,-.105,.105);
    if((p.y||0)>.05) {
      ankle.y+=.08+Math.max(0,s)*((act==='layup'||act==='dunk')?.29:.065);
      ankle.z+=Math.max(0,s)*((act==='layup'||act==='dunk')?.22:.075);
    }
    origin.copy(l.thigh.position).add(r.pelvis.position);
    pole.set(kn[0]*flip*.79+s*.08,origin.y-.37,Math.max(.10,kn[2])+.29);
    solve(l.thigh,l.shin,r.legLength,r.shinLength,origin,ankle,pole,identity,false,1);
    // Keep the shoe sole planted at stance, and allow toe-off in flight.
    lowerQ.copy(l.thigh.quaternion).multiply(l.shin.quaternion);
    const footPitch=clamp(-Math.atan2(ft[1]-ah[1],Math.max(.08,ft[2]-ah[2]))-.52,-.56,.88)*run;
    targetQ.setFromEuler(footEuler.set(footPitch,.10*s,0,'YXZ'));
    l.foot.quaternion.copy(lowerQ).invert().multiply(targetQ);

    const swap=(free!==pose&&field==='right'),sample=swap?free:pose, armField=swap?'left':field, mirrorArm=swap?-flip:flip;
    const sh=sample[armField+'Shoulder'],el=sample[armField+'Elbow'],wr=sample[armField+'Wrist'],hd=sample[armField+'Hand'];
    origin.copy(a.upper.position).applyQuaternion(r.chest.quaternion).add(r.chest.position).add(r.pelvis.position);
    pole.set(origin.x+(el[0]-sh[0])*mirrorArm,origin.y+el[1]-sh[1],origin.z+el[2]-sh[2]);
    target.set(origin.x+(wr[0]-sh[0])*mirrorArm,origin.y+(wr[1]-sh[1]),origin.z+(wr[2]-sh[2]));
    if(guarding||act==='block'||act==='rebound') {
      const raised=act==='block'||act==='rebound',steal=act==='steal'&&i===0;
      target.set(s*(raised?.36:steal?.17:.54),origin.y+(raised?.48:steal?-.12:-.26),origin.z+(raised?.22:steal?.54:.24));
      pole.set(s*.46,origin.y+(raised?.175:-.18),origin.z+(raised?.022:-.07));
    } else if(act==='pass') {
      const extend=smooth(1-p.actionTime/.28,0,.54);target.set(s*.16,origin.y+mix(-.20,-.05,extend),origin.z+mix(.31,.58,extend));
      pole.set(s*.34,origin.y-.17,origin.z+.17);
    } else if(clip==='shoot') {
      const main=s===-flip;
      if(charging||inbound) {
        // The shooting wrist rises from the waist; the guide hand cups the opposite side.
        const lift=inbound?0:smooth(m.charge,0,.70);
        target.x=mix(s*.13,main?s*.125:s*.087,lift);
        target.y=r.pelvis.position.y+mix(.20,main?.75:.72,lift);
        target.z=r.pelvis.position.z+mix(.36,.255,lift);
      } else if(act==='layup'||act==='dunk') {
        target.set(main?s*.20:s*.32,origin.y+(main?.55:.11),origin.z+(main?.21:.16));
      } else {
        target.x=mix(target.x,s*.16,.60);
        if(main)target.y+=.055;
      }
    } else if(!has) {
      // The free arm in the captured run supplies both arm swings, offset by one footfall.
      target.x=mix(s*(receiving?.16:.26),target.x,run);
      target.z=mix(receiving?.44:.28,target.z,run);target.y=mix(origin.y-(receiving?.18:.31),target.y,run);
    }
    solve(a.upper,a.fore,r.armLength,r.foreLength,origin,target,pole,r.chest.quaternion,true,blend);
    lowerQ.copy(r.chest.quaternion).multiply(a.upper.quaternion).multiply(a.fore.quaternion);
    tip.set((hd[0]-wr[0])*mirrorArm,hd[1]-wr[1],hd[2]-wr[2]).normalize();
    if(guarding)tip.set(s*.25,-.25,.70).normalize();
    if(shooting(act)&&s===-flip)tip.set(0,-.48,.75).normalize();
    if(inbound||charging)tip.set(-s*.32,charging?.50:.28,.41).normalize();
    tip.applyQuaternion(lowerQ.invert());targetQ.setFromUnitVectors(down,tip);
    a.hand.quaternion.slerp(targetQ,blend);
  }
  if(has) {
    r.heldUntil=time;
    // Convert from joint-local coordinates only after limbs and feet have been posed.
    const right=palmPoint(r.arms[0].hand,-1,hold), left=palmPoint(r.arms[1].hand,1,tip);
    floorBall(left,right,r,p,clip,phase,charging,inbound,mirror);
  } else r.displayBall=null;
}

// An airborne ball starts where its handler last showed it. Fade that small visual
// offset into the authoritative flight path before a defender can intercept the pass.
export function displayBasketball(match,players) {
  const b=match.ball;
  if(b.owner>=0)return players[b.owner]?.displayBall||b;
  const f=b.flight, prev=players[f?.fromId];
  if(!prev || (b.mode!=='pass'&&b.mode!=='shot') || f.time>=.13 || !Number.isFinite(prev.heldUntil) ||
      Math.abs(match.elapsed-f.time-prev.heldUntil)>.16)return b;
  const offset=(1-clamp(f.time/.13,0,1))**2;
  return releaseBall.set(b.x+(prev.gripPoint.x-f.from.x)*offset,
    b.y+(prev.gripPoint.y-f.from.y)*offset,b.z+(prev.gripPoint.z-f.from.z)*offset);
}

import {clamp} from './worldPhysics.js';

export const PIP_SPOTS = [{x:1135,y:560},{x:1465,y:511},{x:1800,y:500}];

export function checkpoint(scene, progress) {
  if (scene === 'lighthouse') {
    if (progress.glider) return [2570,586];
    if (progress.mirror) return [2190,488];
    if (progress.rope) return [970,412];
    return [135,586];
  }
  if (progress.signal) return [2500,586];
  if (progress.pipFound) return [[0,0],[1160,586],[1480,537],[1820,526]][progress.pipFound];
  if (progress.ticket) return [890,488];
  return [125,586];
}

// Interaction and guidance use the same positions. A clue behind the player
// remains reachable even when they have walked out of sight of it.
export function objective(scene, pr, w) {
  if (scene==='harbor') {
    if (!pr.ticket) return {
      id:'ticket', label:'Catch ticket', x:w.ticketX,
      y:w.ticketSettled ? 451 : 486+Math.sin(w.time*4)*25,
      range:78, hint:'Jump to the blue thread on the tallest crate.'
    };
    if (pr.pipFound<3) {
      const spot=PIP_SPOTS[pr.pipFound];
      return {id:'pip-'+(pr.pipFound+1),label:['Try the barrel','Try a whistle','Try the pine'][pr.pipFound], x:spot.x, y:spot.y-15, range:93,
        hint:['Peek around the barrel. Can you see a striped tail?', 'Look by the lost and found hut!', 'A pine tree is giggling. Check the crate under its branches.'][pr.pipFound]};
    }
    if (!pr.signal) return {id:'signal-found',label:'Listen in',x:2450,y:548,range:92,hint:'Watch the lights. All five glow beside the radio hut.'};
    return {id:'board-boat',label:'Board Pip’s boat',x:2825,y:548,range:100,hint:'Find Pip’s boat at the far dock.'};
  }
  if (!pr.rope) return {id:'rope',label:'Pull the rope',x:952,y:375,range:85,hint:'Climb the stone steps to the hanging gold loop.'};
  if (!pr.mirror) return {id:'mirror',label:'Aim the light',x:2135,y:448,range:85,hint:'Cross the bridge and climb up to the mirror.'};
  return {id:pr.glider?'test-glider':'glider',label:pr.glider?'Test Wren’s escape':'Inspect the wing',
    x:2650,y:543,range:100,hint:'Stand next to the silver wing in the reeds.'};
}

export function withinReach(goal,w) {
  const p=w.player;
  if (goal.id==='ticket' && (!w.ticketSettled||!p.jumps||p.distance<200)) return false;
  if (goal.id.startsWith('pip-') && w.pipFrom && w.pipMove<1) return false;
  return Math.abs(p.x-goal.x)<goal.range && Math.abs(p.y-37-goal.y)<86;
}

export function followCamera(w,scene,dims,dt,snap=false) {
  const width=dims.w/dims.scale;
  const subject=w.seek?w.seek.goal.x-45:w.winding?Math.max(1390,1610-width*.20):w.aiming?2670-Math.min(250,width*.18):w.player.x+width*.10;
  const target=clamp(subject-width/2,0,Math.max(0,(scene==='harbor'?3400:3000)-width));
  // Keep the same response in seconds at 30, 60 and 120 Hz, and come to a
  // complete stop so subpixel drift cannot keep shimmering against the sky.
  w.camera=snap||Math.abs(w.camera-target)<.06 ? target : target+(w.camera-target)*Math.exp(-dt*6.5);
}

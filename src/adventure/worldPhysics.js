export const WORLD_HEIGHT = 720;
export const PLAYER = { width: 30, height: 62, speed: 270, jump: 555, gravity: 1570 };
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const HARBOR_PLATFORMS = [
 {x:0,y:586,w:3400,type:'ground'},
 {x:590,y:540,w:150,type:'crate'}, {x:780,y:488,w:185,type:'crate'},
 {x:1340,y:537,w:220,type:'dock'}, {x:1680,y:526,w:220,type:'crate'},
];
export const LIGHTHOUSE_PLATFORMS = [
 {x:0,y:586,w:1430,type:'ground'}, {x:1860,y:586,w:1140,type:'ground'},
 {x:380,y:532,w:200,type:'rock'}, {x:610,y:472,w:200,type:'rock'},
 {x:835,y:412,w:220,type:'stone'}, {x:1080,y:444,w:190,type:'stone'},
 {x:1290,y:473,w:160,type:'rock'},
 {x:1925,y:536,w:150,type:'rock'}, {x:2050,y:488,w:175,type:'stone'},
];
export function makePlayer(scene='harbor') {return {x:scene==='harbor'?125:135,y:586,vx:0,vy:0,grounded:true,gliding:false,facing:1,jumps:0,distance:0,coyote:0,jumpBuffer:0,jumpCooldown:0,safeX:135,safeY:586};}
export function stepPlayer(player, input, dt, platforms, {assist=true,width=3400}={}) {
 const direction=(input.right?1:0)-(input.left?1:0);
 player.vx += (direction*PLAYER.speed-player.vx)*Math.min(1,dt*(player.grounded?18:8));
 if(direction)player.facing=direction;
 player.coyote=player.grounded?.12:Math.max(0,player.coyote-dt);
 player.jumpCooldown=Math.max(0,player.jumpCooldown-dt);
 if(input.jump){player.jumpBuffer=.14;input.jump=false;}else player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);
 const ahead=platforms.some(p=>p.type!=='ground' && player.y-p.y>=24 && player.y-p.y<=130 && (direction>0?p.x-player.x>8 && p.x-player.x<95:player.x-(p.x+p.w)>8 && player.x-(p.x+p.w)<95));
 if((player.jumpBuffer>0||(assist&&direction&&ahead))&&player.coyote>0&&player.jumpCooldown===0){player.vy=-PLAYER.jump;player.grounded=false;player.coyote=0;player.jumpBuffer=0;player.jumpCooldown=.24;player.jumps++;}
 const oldX=player.x, oldY=player.y;
 player.x=clamp(player.x+player.vx*dt,22,width-25);
 // Tall wooden crates have solid sides. Stone ledges remain one-way platforms,
 // so a missed jump never wedges the child beneath the lighthouse stairs.
 for(const platform of platforms){
  if(platform.type!=='crate'||oldY<=platform.y+3||oldY-PLAYER.height>=586)continue;
  if(player.vx>0&&oldX+12<=platform.x+1&&player.x+12>platform.x){player.x=platform.x-12;player.vx=0;}
  if(player.vx<0&&oldX-12>=platform.x+platform.w-1&&player.x-12<platform.x+platform.w){player.x=platform.x+platform.w+12;player.vx=0;}
 }

 player.distance+=Math.abs(player.x-oldX);
 // The parasol supplies drag only on descent. Releasing it restores full gravity.
 player.gliding=!!input.glide&&!player.grounded&&player.vy>=0;
 player.vy+=PLAYER.gravity*dt;
 if(player.gliding)player.vy=Math.min(player.vy,94);
 player.y+=player.vy*dt;
 player.grounded=false;
 if(player.vy>=0){
  let landing=null;
  for(const p of platforms){if(player.x+12>p.x&&player.x-12<p.x+p.w&&oldY<=p.y+4&&player.y>=p.y&&(!landing||p.y<landing.y))landing=p;}
  if(landing){player.gliding=false;player.y=landing.y;player.vy=0;player.grounded=true;player.safeX=player.x;player.safeY=player.y;}
 }
 if(player.y>790){player.gliding=false;player.x=player.safeX-20*player.facing;player.y=player.safeY;player.vx=0;player.vy=0;player.grounded=true;return {rescued:true};}
 return {rescued:false};
}

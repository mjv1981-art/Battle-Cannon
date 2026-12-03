import { WORLD } from './simulation.mjs';

const { width } = WORLD;
const cool = '#9ee3ec', warm = '#ffae83', alien = '#c4a5f7', cargo = '#ffd39a';
const spriteWidths = { fighter:68, hauler:98, drone:63, gunship:88, saucer:80, walker:34 };
const sprites = Object.fromEntries(Object.keys(spriteWidths).map(key=>{
  const image=new Image();
  image.src=new URL(`./tactical/art/backstage/${key}.webp`,document.baseURI);
  return [key,image];
}));

function drawSprite(ctx,key,foot=false) {
  const image=sprites[key];
  if (!image.complete || !image.naturalWidth) return;
  const w=spriteWidths[key], h=w*image.naturalHeight/image.naturalWidth;
  ctx.drawImage(image,-w/2,foot?-h:-h/2,w,h);
}
// Each flight stores its sprite, palette, starting x, lane y, signed speed and scale.
const missions = {
  ridge:{
    flights:[
      ['fighter',cool,170,148,510,1.05], ['fighter',cool,40,172,510,.83],
      ['fighter',warm,1380,218,-465,.97], ['fighter',warm,1520,245,-465,.81],
      ['fighter',cool,755,240,325,.66], ['fighter',warm,1110,117,-380,.64],
      ['fighter',cool,420,305,390,.79], ['fighter',warm,1430,304,-435,.83]
    ],
    volleys:[[0,2,1.8,.2],[2,1,2.1,1.2],[6,7,2.2,.95],[7,4,2.6,.6]],
    strikes:[[130,265],[390,342],[630,352],[870,292],[1130,240],[1390,184],[1510,292]]
  },
  supply:{
    flights:[
      ['hauler',cargo,320,216,89,1.16], ['hauler',cargo,90,255,89,.87],
      ['drone',cool,460,186,146,.78], ['drone',warm,1350,218,-270,.83],
      ['fighter',cool,150,142,475,.94], ['fighter',warm,1180,179,-415,.89],
      ['drone',cool,550,300,215,.63], ['drone',warm,1230,305,-180,.68]
    ],
    volleys:[[3,0,1.9,.5],[2,3,2.2,1.3],[5,4,2.4,.9],[6,7,2.6,.35]],
    strikes:[[125,331],[370,290],[585,348],[805,306],[1095,298],[1310,233],[1460,354]]
  },
  rain:{
    flights:[
      ['gunship',cool,245,282,135,1.1], ['gunship',warm,1360,259,-143,.94],
      ['gunship',cool,85,245,135,.8], ['gunship',warm,1190,225,-143,.71],
      ['fighter',cool,505,130,460,.82], ['fighter',warm,1470,170,-450,.9],
      ['drone',cool,540,324,220,.69], ['drone',warm,1260,330,-235,.65]
    ],
    volleys:[[0,1,1.8,.45],[1,2,2.4,1.7],[4,5,2.1,.66],[5,4,2.7,1.1],[7,6,2.2,.8]],
    strikes:[[125,237],[341,323],[587,278],[851,367],[1095,315],[1318,300],[1480,360]],
    searchlights:true
  },
  signal:{
    flights:[
      ['drone',cool,380,243,285,.95], ['drone',cool,284,217,285,.72],
      ['drone',warm,1170,175,-287,.94], ['drone',warm,1260,201,-287,.79],
      ['hauler',cargo,200,300,77,.84], ['fighter',cool,530,128,503,.93],
      ['fighter',warm,1140,117,-483,.81], ['drone',warm,1480,307,-245,.74],
      ['drone',cool,760,329,239,.64]
    ],
    volleys:[[0,3,1.4,.3],[2,1,1.7,.9],[1,2,2.0,1.4],[7,8,1.9,.35],[5,6,2.4,.4]],
    strikes:[[145,302],[420,229],[650,365],[875,315],[1090,342],[1284,212],[1470,310]]
  },
  moon:{
    flights:[
      ['saucer',alien,1130,200,-207,1.03], ['saucer',alien,1300,230,-207,.81],
      ['fighter',cool,280,245,471,.91], ['fighter',cool,159,258,471,.73],
      ['saucer',alien,1520,291,-278,.84], ['fighter',cool,715,141,425,.75],
      ['saucer',alien,1190,125,-343,.75], ['fighter',cool,310,307,390,.66]
    ],
    volleys:[[0,2,1.8,.9],[2,1,2.1,1.45],[4,7,2.2,.66],[5,6,2.5,.35],[6,5,2.3,1.13]],
    strikes:[[155,294],[385,344],[602,272],[835,369],[1080,323],[1325,279],[1460,380]],
    walkers:true
  }
};

const wrap = (value, length) => ((value % length) + length) % length;
function flightX(flight,time) {
  return wrap(flight[2]+flight[4]*time+100,width+200)-100;
}
function flightY(flight,time) {
  const fast=flight[0]==='fighter' || flight[0]==='saucer';
  return flight[3]+Math.sin(time*(fast?1.46:.82)+flight[2]*.016)*(fast?22:8);
}

function silhouette(ctx,points,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(points[0][0],points[0][1]);
  for (let i=1; i<points.length; i++) ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function paintFlight(ctx,flight,time,reduced,searchlights) {
  const [classId,palette,,,speed,scale]=flight;
  const x=flightX(flight,time);
  if (x < -75 || x > width+75) return;
  ctx.save();
  ctx.translate(x,flightY(flight,time));
  ctx.scale(Math.sign(speed)*scale,scale);
  if (classId==='fighter' && !reduced) ctx.rotate(Math.cos(time*1.46+flight[2]*.016)*.14);
  if (searchlights && classId==='gunship') {
    const aim=31+Math.sin(time*1.25)*18;
    ctx.globalAlpha=.16;
    silhouette(ctx,[[17,4],[aim+45,115],[aim-17,115]],'#b8d9ed');
  }
  if (!reduced && Math.abs(speed)>200) {
    // Twin contrails and a shorter bright core make speed readable on small screens.
    const tail=spriteWidths[classId]*.33;
    const length=Math.abs(speed)*.15;
    ctx.strokeStyle=palette;
    ctx.lineWidth=2.1;
    ctx.globalAlpha=.30;
    ctx.beginPath();
    for (const y of [-3,3]) {
      ctx.moveTo(-tail-length,y*2);
      ctx.lineTo(-tail,y);
    }
    ctx.stroke();
    ctx.globalAlpha=.74;
    ctx.lineWidth=3;
    ctx.beginPath();
    ctx.moveTo(-tail-length*.35,0);
    ctx.lineTo(-tail,0);
    ctx.stroke();
  }
  ctx.globalAlpha=.88;
  drawSprite(ctx,classId);
  ctx.globalAlpha=.61;
  ctx.fillStyle=palette;
  ctx.fillRect(-spriteWidths[classId]*.31,2,4,2);
  if (!reduced && wrap(time+flight[2]*.01,2.6)<.13) {
    ctx.globalAlpha=.76;
    ctx.fillRect(spriteWidths[classId]*.46,1,11,2.5);
  }
  ctx.restore();
}

function paintVolley(ctx,mission,volley,time) {
  const [attacker,defender,period,phase]=volley;
  const source=mission.flights[attacker], target=mission.flights[defender];
  const elapsed=wrap(time+phase,period);
  const travel=.57;
  if (elapsed>travel+.27) return;
  const start=time-elapsed;
  const x=flightX(source,start), y=flightY(source,start);
  const endX=flightX(target,start+travel), endY=flightY(target,start+travel);
  const span=endX-x;
  if (Math.abs(span)<90 || Math.abs(span)>1300 || Math.sign(span)!==Math.sign(source[4])) return;
  ctx.strokeStyle=source[1];
  ctx.lineWidth=2.55;
  ctx.globalAlpha=.67;
  ctx.beginPath();
  for (let i=0;i<4;i++) {
    const f=(elapsed-i*.085)/travel;
    if (f<0 || f>1) continue;
    const tail=Math.max(0,f-.059);
    ctx.moveTo(x+span*tail,y+(endY-y)*tail+i*4);
    ctx.lineTo(x+span*f,y+(endY-y)*f+i*4);
  }
  ctx.stroke();
}

function paintDistantBurst(ctx, x, y, elapsed, color, scale) {
  if (elapsed>1.9) return;
  ctx.fillStyle='#5d6874';
  for (let i=0; i<3; i++) {
    const rise=elapsed-i*.12;
    if (rise<0) continue;
    ctx.globalAlpha=(1-rise/1.95)*.26;
    ctx.beginPath();
    ctx.ellipse(x+rise*11+i*4,y-rise*(9+i*5),(6+rise*9)*scale,(3+rise*5)*scale,0,0,Math.PI*2);
    ctx.fill();
  }
  if (elapsed<.48) {
    const energy=1-elapsed/.48;
    const radius=(44+elapsed*29)*scale;
    const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
    glow.addColorStop(0,color);
    glow.addColorStop(1,'#0000');
    ctx.globalAlpha=.80*energy;
    ctx.fillStyle=glow;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    ctx.fillStyle='#fff1c9';
    ctx.beginPath();
    ctx.ellipse(x,y,(5+elapsed*22)*scale,(3+elapsed*13)*scale,0,0,Math.PI*2);
    ctx.fill();
  }
  if (elapsed<.84) {
    ctx.globalAlpha=.65*(1-elapsed/.84);
    ctx.strokeStyle=color;
    ctx.lineWidth=2.25;
    ctx.beginPath();
    for (let i=0;i<12;i++) {
      const angle=i*2.4;
      const r=(6+elapsed*(40+i*5))*scale;
      const dx=Math.cos(angle), dy=Math.sin(angle), drop=elapsed*elapsed*14;
      ctx.moveTo(x+dx*r,y+dy*r+drop);
      ctx.lineTo(x+dx*(r+7),y+dy*(r+7)+drop);
    }
    ctx.stroke();
  }
}

function paintAlienTroops(ctx,time,reduced) {
  // The patrol walks along a lit middle-distance shelf in the moon painting.
  for (let i=0; i<6; i++) {
    const x=745+wrap(149+i*97-time*(11+i%2),455);
    const y=426+Math.sin(x*.007)*15+i%2*10;
    const step=Math.sin(time*7+i);
    ctx.save();
    ctx.translate(x,y-(reduced?0:Math.abs(step)*2));
    ctx.scale(-(.88+i%3*.08),.88+i%3*.08);
    ctx.rotate(reduced?0:step*.07);
    ctx.globalAlpha=.77;
    drawSprite(ctx,'walker',true);
    if (!reduced && wrap(time+i*.31,3.4)<.12) {
      ctx.globalAlpha=.48;
      ctx.fillStyle=alien;
      ctx.fillRect(13,-18,28,1.6);
    }
    ctx.restore();
  }
}

export function paintBackstage(ctx,state,time,reduced) {
  const mission=missions[state.map.id];
  if (!mission) return;
  const sceneTime=reduced ? 0 : time;
  ctx.save();
  if (mission.walkers) paintAlienTroops(ctx,sceneTime,reduced);
  if (!reduced) {
    const tint=mission.walkers?alien:mission.searchlights?cool:warm;
    for (let i=0; i<mission.strikes.length; i++) {
      const [x,y]=mission.strikes[i], period=4.6+(i%3)*.72;
      const clock=sceneTime+i*.81+.16;
      const cycle=Math.floor(clock/period);
      const drift=Math.sin(cycle*5.9+i*71);
      paintDistantBurst(ctx,x+drift*41,y+drift*14,wrap(clock,period),tint,.74+i%3*.18);
    }
    for (const volley of mission.volleys) paintVolley(ctx,mission,volley,sceneTime);
  }
  for (const flight of mission.flights) paintFlight(ctx,flight,sceneTime,reduced,mission.searchlights);
  ctx.restore();
}


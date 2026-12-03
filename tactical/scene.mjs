import { WORLD, VEHICLES, WEAPONS, SUPPLIES, ground, tilt, rock, preview, clamp } from './simulation.mjs';
import { paintBackstage } from './backstage.mjs';
const { width: W, height: H } = WORLD;
const palettes = [
  ['#4fbded','#1a6389','#a5e7fa','#0b354f'],
  ['#ef8c4b','#93482d','#ffd6a3','#592f22']
];
const vehicleSprites = {
  tank:   { row:0, height:146, width:53, gunHeight:45, socket:[235,47], pin:[6,23] },
  rockets:{ row:1, height:93,  width:54, gunHeight:117, socket:[91,177], pin:[94,110] },
  siege:  { row:2, height:154, width:57, gunHeight:78, socket:[255,345], pin:[9,39] }
};
function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}
function surface(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function canvas(w, h) {
  const result = document.createElement('canvas');
  result.width = w; result.height = h;
  return result;
}
function image(path) {
  const img=new Image();img.src=new URL('./tactical/art/'+path+'.webp',document.baseURI);return img;
}
const ready=img=>img.complete && img.naturalWidth>0;
export function makeScene(element) {
  const ctx=element.getContext('2d',{alpha:false});
  const back=Object.fromEntries(['ridge','supply','rain','moon'].map(k=>[k,image('backgrounds/'+k)]));
  const tex=Object.fromEntries(['turf','stone','soil','regolith'].map(k=>[k,image('materials/'+k)]));
  const bodies=['blue','orange'].map(k=>image('vehicles/'+k)), pyro=image('airburst');
  const land=canvas(W,H), groundCtx=land.getContext('2d'), random=surface(5062);
  const rain=Array.from({length:115},()=>[random()*W,random()*H,7+random()*16]);
  const particles = [], faded = [], rings = [], notices = [];
  let previous = null, version = -1, shake = 0, flash = 0, metric = { x: 0, y: 0, sx: 1, sy: 1 }, time = 0;

  function shape(state) {
    groundCtx.beginPath();
    for (let x = 0; x <= W; x += 4) {
      const y = ground(state, x);
      if (x === 0) groundCtx.moveTo(x, y);
      else groundCtx.lineTo(x, y);
    }
    groundCtx.lineTo(W,H); groundCtx.lineTo(0,H); groundCtx.closePath();
  }
  function terrain(state) {
    const stamp=state.terrainVersion*5+Object.values(tex).filter(ready).length;
    if(previous===state && version===stamp)return;
    previous=state;version=stamp;
    const c=groundCtx;c.clearRect(0,0,W,H);c.save();shape(state);c.clip();
    c.fillStyle='#424b41';c.fillRect(0,0,W,H);
    for(let x=0;x<W;x+=2){
      const y=ground(state,x), depth=y-state.originalTerrain[x/2];
      const d=Math.min(...state.map.rock.map(([a,b])=>Math.max(a-x,x-b)));
      const draw=(img,alpha,u)=>{
        if(!ready(img)||alpha<=0)return;
        const period=img.width-3, q=Math.floor(u/period), col=q%2?period-u%period:u%period;
        c.globalAlpha=alpha;c.drawImage(img,col,0,2,img.height,x,y-2,2.05,Math.max(340,H-y+4));
      };
      draw(state.map.moon?tex.regolith:tex.turf,1,x*.84);
      draw(tex.stone,clamp((28-d)/50+Math.sin(x*.019)*.17,0,1)*(state.map.moon?.4:1),x*.93+120);
      if(depth>2)draw(state.map.moon?tex.regolith:tex.soil,clamp(depth/9,0,1),x+80);
    }
    c.globalAlpha=1;const shade=c.createLinearGradient(0,535,0,H);
    shade.addColorStop(0,'#08132100');shade.addColorStop(1,'#08132175');c.fillStyle=shade;c.fillRect(0,0,W,H);c.restore();
  }
  function resize() {
    const bounds = element.getBoundingClientRect();
    const p = Math.min(devicePixelRatio || 1, 1.75);
    const w = Math.max(1, Math.round(bounds.width * p)), h = Math.max(1, Math.round(bounds.height * p));
    if (element.width !== w || element.height !== h) { element.width = w; element.height = h; }
    const ratio = Math.min(w / W, h / H);
    metric = { x: (w - W*ratio)/2, y: (h-H*ratio)/2, sx: ratio, sy: ratio };
  }
  function worldX(clientX) {
    const box = element.getBoundingClientRect();
    return clamp(((clientX - box.left) / box.width * element.width - metric.x) / metric.sx, 28, W-28);
  }
  function reset() {
    [particles, faded, rings, notices].forEach(list => { list.length = 0; });
    shake = 0; flash = 0;
  }
  function puff(x, y, count, speed, colors, size, kind = 'dust', axis = 0) {
    for (let i = 0; i < count && particles.length < 400; ++i) {
      const angle = kind === 'smoke' ? axis + (Math.random()-.5)*1.4 : Math.random()*Math.PI*2;
      const v = speed * (.15 + Math.random()*.85);
      const life = kind === 'smoke' ? .52 + Math.random()*.94 : .26 + Math.random()*.91;
      particles.push({ x, y, vx: Math.cos(angle)*v, vy: Math.sin(angle)*v, life, initial: life,
        size: size * (.32 + Math.random()*.7), color: colors[i%colors.length], kind });
    }
  }
  function onEvent(event) {
    const { x, y, type } = event;
    if (type === 'shot') {
      puff(x,y,17,105,['#d3dbd5','#8c9fa9','#bac6bd'],13,'smoke',Math.atan2(event.vy,event.vx));
      puff(x,y,6,156,['#ffdfab','#fb995b'],5,'spark');
    }
    if (type === 'trail') faded.push({ points: event.points, life: .78, color: WEAPONS[event.key].color });
    if (type === 'impact' || type === 'hazard-impact' || type === 'destroy') {
      const end = type === 'destroy';
      const strong = event.key === 'crater' || event.key === 'orbit' || type === 'hazard-impact';
      shake = Math.max(shake,end ? 32 : strong ? 12 : 6);
      flash = Math.max(flash,end ? 1 : strong ? .25 : .10);
      const scale = end ? 2.4 : strong ? 1.45 : .85;
      rings.push({ x,y,life: end ? 1.44 : .82, max: end ? 1.44 : .82, scale, end, color: event.color ?? WEAPONS[event.key]?.color ?? '#ffdc8a' });
      puff(x,y,Math.round(30*scale),160*scale,['#fff1b0',event.color ?? '#ffca72','#fd702f'],5.2,'spark');
      puff(x,y,Math.round(20*scale),125*scale,event.surface === 'rock' ? ['#64727b','#a6a5a0'] : ['#815a43','#a57c52','#544134'],9,'debris');
      puff(x,y,Math.round(10*scale),58*scale,['#a19b91','#6f7776'],20,'smoke',-Math.PI/2);
      if (end) puff(x,y,31,182,['#432f2b','#67514a','#9a8272'],34,'smoke',-Math.PI/2);
    }
    if (type === 'orbital') rings.push({ x,y,life:.42,max:.42,scale:2,end:false,color:'#ffd7fa',beam:true });
    if (type === 'damage' || type === 'pickup' || type === 'deploy') {
      const name = type === 'damage' ? `−${event.damage}` : SUPPLIES[event.key ?? event.kind]?.name;
      notices.push({ x,y:y-16, text:name,life:1.12,color:type === 'damage' ? '#ffdbb6' : '#bceedd' });
    }
  }
  function trace(points, color, alpha) {
    if (points.length < 2) return;
    ctx.globalAlpha = alpha * .28;
    ctx.strokeStyle = '#cfdbdd'; ctx.lineWidth = 5;
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.stroke();
    ctx.globalAlpha = alpha * .87;
    ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function background(state,padding){
    const img=back[state.map.id]??back.supply;
    if(ready(img))ctx.drawImage(img,-padding,-padding/2,W+padding*2,H+padding);
    else {ctx.fillStyle='#354d60';ctx.fillRect(0,0,W,H);}
  }
  function blastContour(state,x,radius,edge) {
    const left=Math.max(0,x-radius), right=Math.min(W,x+radius);
    ctx.beginPath();
    ctx.moveTo(left,edge);
    for (let at=left;at<right;at+=4) ctx.lineTo(at,ground(state,at));
    ctx.lineTo(right,ground(state,right));
    ctx.lineTo(right,edge);
    ctx.closePath();
  }
  function paintBlast(state,ring,p,reduced) {
    const { x,y,end,scale,color }=ring;
    const size=end ? 296 : 128*scale;
    if (end && p<.55) {
      const radius=116+p*160;
      const light=ctx.createRadialGradient(x,y,4,x,y,radius);
      light.addColorStop(0,'#ffd198cc');
      light.addColorStop(.55,'#fa913981');
      light.addColorStop(1,'#fa913900');
      ctx.save();
      blastContour(state,x,radius,H+42);
      ctx.clip();
      ctx.globalAlpha=(1-p/.55)*(reduced?.30:1);
      ctx.fillStyle=light;
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
      ctx.restore();
      if (!ring.dust) {
        ring.dust=true;
        for (const offset of [-44,0,44]) {
          const at=clamp(x+offset,0,W);
          puff(at,ground(state,at)-4,7,69,['#aca091','#77665a'],20,'smoke',-Math.PI/2);
        }
      }
    }
    ctx.save();
    // Hide the plume behind the live crest and crater walls.
    blastContour(state,x,size/2+8,-42);
    ctx.clip();
    if (ready(pyro)) {
      const f=Math.min(15,Math.floor(p*16)), cw=pyro.width/4, ch=pyro.height/4;
      ctx.globalAlpha=Math.min(reduced?.76:1,(1-p)*3);
      ctx.drawImage(pyro,(f%4)*cw,Math.floor(f/4)*ch,cw,ch,x-size/2,y-size/2,size,size);
    } else {
      const radius=11+p*size*.42;
      const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
      glow.addColorStop(0,'#fff3cb');
      glow.addColorStop(.4,color);
      glow.addColorStop(1,'#ff7b2700');
      ctx.globalAlpha=(1-p)*(reduced?.6:1);
      ctx.fillStyle=glow;
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    ctx.restore();
  }
  function hazardMarker(state, hazard, reduced) {
    const { x, radius, color, stage, name } = hazard;
    const left = Math.max(0,x-radius), right = Math.min(W,x+radius);
    const y = ground(state,x);
    const points = [];
    for (let at=left; at<right; at+=5) points.push([at,ground(state,at)]);
    points.push([right,ground(state,right)]);
    ctx.save();
    ctx.globalAlpha=.31;
    polygon(ctx,[...points,...points.map(([px,py])=>[px,py-16]).reverse()],color);
    ctx.globalAlpha=1;
    ctx.strokeStyle=color;
    ctx.lineWidth=3;
    ctx.setLineDash([6,5]);
    ctx.beginPath();
    points.forEach(([px,py],i)=>i?ctx.lineTo(px,py-16):ctx.moveTo(px,py-16));
    ctx.stroke();
    ctx.setLineDash([]);
    for (const edge of [left,right]) {
      const floor=ground(state,edge);
      ctx.fillStyle=color;
      ctx.fillRect(edge-2,floor-34,4,34);
    }
    ctx.textAlign='center';
    ctx.font='800 20px system-ui';
    ctx.lineWidth=6;ctx.strokeStyle='#15202b';ctx.fillStyle=color;
    const label=name.toUpperCase();
    const halfLabel=ctx.measureText(label).width/2+7;
    const labelX=clamp(x,halfLabel,W-halfLabel);
    ctx.strokeText(label,labelX,y-70);ctx.fillText(label,labelX,y-70);
    if (stage === 'falling' && !reduced) {
      const progress=clamp(1-hazard.remaining/hazard.duration,0,1);
      if (hazard.key === 'lightning') {
        trace([[x-29,0],[x+21,y*.31],[x-11,y*.54],[x+12,y*.7],[x,y]],color,.35+progress*.65);
      } else {
        const headX=hazard.originX+(x-hazard.originX)*progress;
        const headY=y*progress**1.25;
        trace([[headX-(x-hazard.originX)*.11,headY-67],[headX,headY]],color,.95);
        ctx.translate(headX,headY);
        ctx.rotate(progress*7);
        if (hazard.key === 'cargo') {
          ctx.fillStyle='#4b3420';ctx.fillRect(-10,-7,20,14);
          ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(-10,-7,20,14);
          ctx.fillStyle=color;ctx.fillRect(-2,-7,4,14);
        } else if (hazard.key === 'meteor' || hazard.key === 'debris') {
          const size=hazard.key==='meteor'?11:7;
          polygon(ctx,[[-size,-2],[-5,-size],[size,-4],[size*.6,size],[-4,size*.6]],color);
          polygon(ctx,[[-5,-2],[-2,-6],[4,0],[0,4]],'#fff7dc');
        } else {
          ctx.fillStyle='#fff7dc';
          ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  function tankSprite(state,tank,i,dt){
    if(tank.dead)return;
    const img=bodies[i], { row,height:h,width:w,gunHeight,socket,pin }=vehicleSprites[tank.kind];
    const atlasY=row*160+3, hullScale=w/338, dh=h*hullScale;
    const slope=Math.atan(tilt(state,tank.x))*.74;
    ctx.save();ctx.translate(tank.x,tank.y+4);ctx.rotate(slope);ctx.scale(tank.face,1);
    ctx.fillStyle='#17202980';ctx.beginPath();ctx.ellipse(0,0,w*.52,4,0,0,Math.PI*2);ctx.fill();
    if(ready(img))ctx.drawImage(img,5,atlasY,338,h,-w/2,-dh,w,dh);
    if(tank.moving){ctx.fillStyle='#bbbda799';for(let j=0;j<6;j++)ctx.fillRect(-w*.4+(j*7+Math.floor(time*19)%8)%40,-1.8,1.6,1);}
    ctx.translate(-w/2+(socket[0]-5)*hullScale,-dh+(socket[1]-atlasY)*hullScale);
    ctx.rotate(-tank.angle*Math.PI/180-slope*tank.face);
    const gunScale=(tank.kind==='rockets'?25:30)/238;
    if(ready(img))ctx.drawImage(img,391,atlasY,238,gunHeight,
      -pin[0]*gunScale-tank.recoil*.48,-pin[1]*gunScale,238*gunScale,gunHeight*gunScale);
    ctx.restore();
    if(tank.armor){ctx.strokeStyle='#a5f9ec';ctx.beginPath();ctx.ellipse(tank.x,tank.y-11,34,19,0,0,Math.PI*2);ctx.stroke();}
    if(state.active===i&&state.phase==='aim')polygon(ctx,[[tank.x-5,tank.y-46],[tank.x+5,tank.y-46],[tank.x,tank.y-40]],palettes[i][2]);
    if(tank.hp<VEHICLES[tank.kind].hp*.42&&Math.random()<1-Math.exp(-8*dt))puff(tank.x,tank.y-19,1,22,['#524f4a'],7,'smoke',-1.6);
  }
  function paint(state, dt, reduced) {
    time += dt;
    resize();
    const decay = (list, cb) => {
      for (let i = list.length-1; i>=0; --i) {
        list[i].life -= dt;
        if (list[i].life <= 0) list.splice(i,1);
        else cb(list[i]);
      }
    };
    shake = Math.max(0,shake - dt*(shake > 14 ? 31 : 35));
    flash = Math.max(0,flash - dt * 4.1);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle = '#0f1a25'; ctx.fillRect(0,0,element.width,element.height);
    const k = reduced ? 0 : shake;
    ctx.setTransform(metric.sx,0,0,metric.sy,metric.x,metric.y);
    ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip();
    ctx.translate(Math.sin(time*82)*k,Math.cos(time*101)*k*.52);
    background(state,k);
    paintBackstage(ctx,state,time,reduced);
    terrain(state);
    ctx.drawImage(land,0,0);
    if (state.map.rain) {
      ctx.strokeStyle = '#d7e9f329'; ctx.lineWidth = 1.25; ctx.beginPath();
      for (const [x,y,l] of rain) {
        const s = (y+time*570)%H, p = (x+time*(65+state.wind)+W)%W;
        ctx.moveTo(p,s); ctx.lineTo(p-6,s-l);
      }
      ctx.stroke();
    }
    if (state.map.hazard) {
      const x = state.map.hazard[0] + 5, y = ground(state,x);
      ctx.fillStyle = '#be9b49'; ctx.fillRect(x-11,y-29,2,29); ctx.fillRect(x+11,y-29,2,29);
      ctx.fillStyle = '#111b23'; ctx.fillRect(x-15,y-31,30,13);
      for (let i=-14;i<8;i+=8) polygon(ctx,[[x+i,y-19],[x+i+5,y-19],[x+i+12,y-30],[x+i+7,y-30]],'#ffd277');
    }
    for (const barrier of state.barriers) {
      polygon(ctx,[[barrier.x-13,barrier.y],[barrier.x-9,barrier.y-50],[barrier.x+8,barrier.y-50],[barrier.x+13,barrier.y]],'#253b47');
      ctx.fillStyle = '#b4c9c6'; ctx.fillRect(barrier.x-8,barrier.y-45,16,3);
    }
    for (const fire of state.fires) {
      for (let x = fire.x-fire.radius; x <= fire.x+fire.radius; x+=9) {
        const y=ground(state,x), f=6+(Math.sin(x*.31+time*15)+1)*6;
        polygon(ctx,[[x-5,y],[x,y-f],[x+5,y],[x,y+2]],x%2 ? '#ffe878' : '#ff8044');
      }
    }
    for (const crate of state.crates) {
      const x=crate.x, y=ground(state,x)-25;
      const color = crate.kind === 'orbit' ? '#f7b9ee' : crate.kind === 'repair' ? '#9ce8c4' : '#f5c775';
      ctx.fillStyle = '#211e1a'; ctx.fillRect(x-14,y-1,28,26);
      ctx.fillStyle = '#665039'; ctx.fillRect(x-12,y+1,24,22);
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(x-11,y+2,22,20);
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = '700 14px system-ui';
      ctx.fillText(({repair:'+', armor:'A', shelter:'S', orbit:'O', gel:'G', rockets:'R', push:'P'})[crate.kind] ?? 'C',x,y+18);
    }
    const aiming = state.phase === 'aim' && state.active === 0;
    if (aiming && !WEAPONS[state.selected].defense && !WEAPONS[state.selected].target) {
      preview(state,state.tanks[0]).forEach(([x,y],i) => {
        ctx.globalAlpha = 1-i*.065; ctx.fillStyle = '#a4edff';
        ctx.beginPath(); ctx.arc(x,y,2.75,0,Math.PI*2); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    const marker = (x, color, label) => {
      const y=ground(state,x);
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.setLineDash([7,5]); ctx.strokeRect(x-97,y-50,194,56); ctx.setLineDash([]);
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = '700 17px system-ui'; ctx.fillText(label,x,y-64);
    };
    if (aiming && state.selected === 'orbit') marker(state.aimTarget,'#ffbdf1','TARGET');
    for (const alert of state.alerts) marker(alert.x,'#ffc3a4','INCOMING');
    if (state.fieldHazard) hazardMarker(state,state.fieldHazard,reduced);
    state.tanks.forEach((tank,i) => tankSprite(state,tank,i,dt));
    decay(faded, trail => trace(trail.points,trail.color,trail.life/.78));
    for (const shot of state.projectiles) {
      trace([...shot.trail,[shot.x,shot.y]],WEAPONS[shot.key].color,.92);
      ctx.save();
      ctx.translate(shot.x,shot.y); ctx.rotate(Math.atan2(shot.vy,shot.vx));
      ctx.fillStyle=WEAPONS[shot.key].color; ctx.globalAlpha=.34;
      ctx.beginPath();ctx.ellipse(-6,0,17,5,0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;ctx.fillStyle='#fff3d4';
      ctx.beginPath();ctx.ellipse(0,0,6,2.8,0,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    decay(rings, ring => {
      const p=1-ring.life/ring.max;
      ctx.globalAlpha = Math.min(1,ring.life*7);
      if (ring.beam) {
        ctx.fillStyle = ring.color; ctx.fillRect(ring.x-8,0,16,ring.y);
        ctx.fillStyle = '#fff5f8'; ctx.fillRect(ring.x-2,0,4,ring.y);
      } else paintBlast(state,ring,p,reduced);
      ctx.globalAlpha=1;
    });
    decay(particles, p => {
      p.x += p.vx*dt; p.y += p.vy*dt;
      p.vy += (p.kind === 'smoke' ? -8 : p.kind === 'spark' ? 130 : 245)*dt;
      if (p.kind==='debris' && p.vy>=0) {
        const floor=ground(state,p.x);
        if (p.y>floor) {
          p.y=floor-1;
          p.vy*=-.30;
          p.vx*=.59;
        }
      }
      ctx.fillStyle=p.color; ctx.strokeStyle=p.color;
      ctx.globalAlpha=p.life/p.initial*(p.kind==='smoke'?.32:1);
      if (p.kind === 'spark') {
        ctx.lineWidth=Math.min(2.8,p.size); ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x-p.vx*.044,p.y-p.vy*.044); ctx.stroke();
      } else if (p.kind === 'smoke') {
        ctx.beginPath(); ctx.arc(p.x,p.y,p.size*(1.6-p.life/p.initial),0,Math.PI*2); ctx.fill();
      } else ctx.fillRect(p.x,p.y,p.size,p.size*.68);
      ctx.globalAlpha=1;
    });
    decay(notices, n => {
      ctx.globalAlpha = Math.min(1,n.life*4); ctx.font = '800 22px system-ui';
      ctx.textAlign='center'; ctx.lineWidth=4; ctx.strokeStyle='#142130';
      const yy=n.y+28*n.life; ctx.strokeText(n.text,n.x,yy);
      ctx.fillStyle=n.color; ctx.fillText(n.text,n.x,yy); ctx.globalAlpha=1;
    });
    if (!reduced && flash > 0) {
      ctx.fillStyle = `rgba(255,225,169,${flash*.21})`; ctx.fillRect(-40,-40,W+80,H+80);
    }
    ctx.restore();
  }
  return { paint, reset, onEvent, worldX };
}


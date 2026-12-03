const library = new URL('./tactical/audio/', document.baseURI);
function clip(name, preload = 'auto', extension = 'wav') {
  const media = new Audio(new URL(`${name}.${extension}`,library).href);
  media.preload = preload;
  return media;
}
const menuScores = ['ensemble-menu-1','ensemble-menu-2'];
const fieldEffects = new Set(['cannon','siege','rocket','earth','rock','crater','knockout']);
const scoreExtension = 'm4a';

export function makeAudio(settings) {
  const music = new Map();
  const names = ['cannon','siege','rocket','earth','rock','crater','push','gel','orbital','knockout','pickup','armor','shelter','target'];
  // The short pickup and target cues have a higher average level than the blasts.
  const gain = { knockout:1, pickup:.46, target:.34 };
  const voices = new Map();
  let mode='silent', track=null, trackName='', allowed=false, duckUntil=0;
  let menuIndex=0, battleIndex=0, critical=false, battleMap='';
  function play(m) { m.play().catch(()=>{}); }
  function unlock() {
    allowed=true;
    mix();
  }
  function musicVolume(now) {
    if (!track) return;
    const recovery = duckUntil ? Math.min(1, Math.max(0, (now-duckUntil)/390)) : 1;
    track.volume = settings.music * (mode === 'menu' ? .55 : .14 + .22 * recovery);
  }
  function mix() {
    musicVolume(performance.now());
    for (const [name,pool] of voices) for (const voice of pool) {
      voice.volume = settings.effects * (gain[name] ?? .84);
      voice.muted = settings.mute || settings.effects === 0;
    }
    if (!track) return;
    track.muted = settings.mute || settings.music === 0;
    if (track.muted) track.pause();
    else if (allowed && track.paused) play(track);
  }
  function update(next, mapId, danger = critical) {
    if (next === 'battle') critical = danger;
    const nextTrack = next === 'menu' ? menuScores[menuIndex] :
      next === 'battle' ? `ensemble-${mapId}-${critical ? 4 : battleIndex+1}` : '';
    const now = performance.now();
    if (next !== mode || nextTrack !== trackName) {
      track?.pause();
      // Finishing a match stops the score but keeps the destruction tail.
      if (next !== mode && next !== 'result') {
        for (const pool of voices.values()) for (const voice of pool) voice.pause();
        duckUntil = 0;
      }
      mode = next;
      trackName = nextTrack;
      if (nextTrack && !music.has(nextTrack)) {
        const score = clip(nextTrack,'metadata',scoreExtension);
        score.loop = next === 'battle' && critical;
        if (!score.loop) score.addEventListener('ended',() => {
          if (!score.ended) return;
          score.currentTime = 0;
          if (next === 'menu' && menuScores[menuIndex] === nextTrack) {
            menuIndex = (menuIndex+1)%menuScores.length;
            if (mode === 'menu') update('menu');
          } else if (next === 'battle' && mapId === battleMap &&
              nextTrack === `ensemble-${mapId}-${battleIndex+1}`) {
            battleIndex = (battleIndex+1)%3;
            if (mode === 'battle' && !critical) update('battle',battleMap);
          }
        });
        music.set(nextTrack,score);
      }
      track = music.get(nextTrack) ?? null;
      mix();
    }
    if (mode === 'battle' && duckUntil) {
      musicVolume(now);
      if (now >= duckUntil + 390) duckUntil = 0;
    }
  }
  function resetBattle(mapId) {
    battleMap=mapId;
    battleIndex=0;
    critical=false;
    for (let i=1;i<=4;i++) {
      const score=music.get(`ensemble-${mapId}-${i}`);
      if (score) score.currentTime=0;
    }
  }
  function event(e) {
    if(!allowed || settings.mute || settings.effects<=0)return;
    let name;
    if(e.type==='shot') name=['rockets','ripple'].includes(e.key)?'rocket':e.key==='heavy'?'siege':'cannon';
    if(e.type==='impact') name=['orbit','gel','crater','push'].includes(e.key)?(e.key==='orbit'?'orbital':e.key):e.surface==='rock'?'rock':'earth';
    if(e.type==='hazard-warning') name='target';
    if(e.type==='hazard-impact') name=e.key==='lightning'?'orbital':e.key==='meteor'?'crater':e.surface==='rock'?'rock':'earth';
    if(e.type==='destroy') name='knockout';
    if(e.type==='pickup'||e.type==='target') name=e.type;
    if(e.type==='deploy') name=e.key;
    if(!names.includes(name))return;
    if(!voices.has(name))voices.set(name,[]);
    const pool=voices.get(name);
    let v=pool.find(item=>item.paused||item.ended);
    if(!v && pool.length<3){v=clip(fieldEffects.has(name)?'field-'+name:name);pool.push(v);}
    if(!v)v=pool.reduce((a,b)=>a.currentTime>b.currentTime?a:b);
    if (name === 'knockout' || name === 'orbital' || name === 'siege') {
      const now = performance.now();
      duckUntil = Math.max(duckUntil, now + (name === 'knockout' ? 1450 : 230));
      musicVolume(now);
    }
    v.currentTime=0;
    v.muted=false;
    v.volume=settings.effects * (gain[name] ?? .84);
    v.playbackRate=.965+Math.random()*.07;play(v);
  }
  return {unlock,mix,update,event,resetBattle};
}

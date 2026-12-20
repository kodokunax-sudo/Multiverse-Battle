/* Молодой Кайдо: бета-фаза 2. Отдельный модуль, не меняет логику остальных боссов. */
(function () {
"use strict";
var S = null, images = {}, sounds = {}, originalRender = null, originalWin = null, originalContext = null;
var canvas = null, ctx = null;
var ASSET = "kaido/";
var imageNames = {
  base:"Кайдо база.PNG", dragon:"Дракон .PNG", crack:"Треск.PNG", vortex:"Вихрь.PNG",
  slash:"Слеш .PNG", transform:"Пердеж.GIF", breath:"Бум.GIF", bite:"Укус.GIF"
};
var soundNames = { danger:"Опасность.mp3", boom:"Бум 1.mp3", slash:"Слеш 1.mp3" };
function loadMedia() {
  Object.keys(imageNames).forEach(function(k) {
    var im = new Image(); im.decoding = "async"; im.src = ASSET + imageNames[k]; images[k] = im;
    im.onerror = function(){ console.warn("[KAIDO] Не удалось загрузить изображение:", im.src); };
  });
  Object.keys(soundNames).forEach(function(k) {
    var au = new Audio(); au.preload = "auto"; au.src = ASSET + soundNames[k]; sounds[k] = au;
    au.onerror = function(){ console.warn("[KAIDO] Не удалось загрузить звук:", au.src); };
  });
}
function play(k, restart) {
  var a = sounds[k]; if (!a) return;
  try { if (restart !== false) a.currentTime = 0; a.volume = (typeof soundMaster === "number" ? Math.max(0, Math.min(1, soundMaster)) : 1); var p=a.play(); if(p&&p.catch)p.catch(function(){}); } catch(e) {}
}
function stop(k) { var a=sounds[k]; if(a){try{a.pause();a.currentTime=0;}catch(e){}} }
function image(k,x,y,w,h,alpha,rotation) {
  var im=images[k]; if(!im||!im.complete||!im.naturalWidth)return false;
  ctx.save(); ctx.globalAlpha=alpha===undefined?1:alpha;
  if(rotation){ctx.translate(x+w/2,y+h/2);ctx.rotate(rotation);ctx.drawImage(im,-w/2,-h/2,w,h);}
  else ctx.drawImage(im,x,y,w,h);
  ctx.restore(); return true;
}
function text(str,x,y,size,color) {
  ctx.save(); ctx.font="bold "+size+"px Arial";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="rgba(0,0,0,.8)";ctx.strokeText(str,x,y);ctx.fillStyle=color||"#fff";ctx.fillText(str,x,y);ctx.restore();
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function makeState() {
  return {
    active:false, phase:"", started:0, last:0, boss:{x:200,y:112,angle:0,scale:1,alpha:1,moveUntil:0,moveTarget:200},
    hp:0,maxHp:0, fakeHp:1, dialogue:"", dialogueAt:0, dialogueIndex:0, transitionAt:0,
    attack:null, attacks:[], nextAttackAt:0, cooldowns:{}, antiHealUntil:0, stunUntil:0,
    playerHpLast:0, slashAudioAt:0, dragon:false, invulnerable:false, biteAt:0, breathAt:0,
    lastDamageAt:0, attackCount:0, deathDone:false, clickCount:0, movePhase:0
  };
}
function active(){return !!(S&&S.active&&typeof arenaActive!=="undefined"&&arenaActive&&arenaCurrentWave===750);}
function say(value, now){S.dialogue=value;S.dialogueAt=now;S.dialogueIndex=0;}
function updateHud() {
  var name=document.getElementById("arenaBossName");
  if(name) name.innerText="МОЛОДОЙ КАЙДО · "+(S.dragon?"ДРАКОНЬЯ ФОРМА":"ВТОРАЯ ФАЗА");
  var timer=document.getElementById("arenaTimer"); if(timer) timer.innerText="∞";
  var hp=document.getElementById("arenaHP"); if(hp) hp.innerText=Math.max(0,Math.ceil(arenaHP));
}
function stopOldArenaTimers() {
  ["arenaAttackInterval","arenaDodgeTimerInterval","arenaPhaseTimeout","wallWarningTimer"].forEach(function(k){
    try { if(window[k])clearInterval(window[k]); } catch(e){}
    try { if(window[k])clearTimeout(window[k]); } catch(e){}
  });
}
function setSkillControlsLocked(locked){["superBtn","superBtn2","superBtnDeactivate","whitebeardSkillBtn","antiSpiralVoidSkillBtn","gurrenToggleBtn","gurrenBackBtn","gurrenDrillBtn"].forEach(function(id){var el=document.getElementById(id);if(!el)return;el.style.opacity=locked?".35":"";el.style.pointerEvents=locked?"none":"";});}
function beginPhase2() {
  if(S&&S.active)return;
  setSkillControlsLocked(false);
  S=makeState(); S.active=true; S.phase="fakehp"; S.started=performance.now(); S.last=S.started;
  S.maxHp=Math.max(1000,Number(arenaBossOriginalMaxHP)||133035); S.hp=0; S.fakeHp=1; S.lastPlayerHitAt=S.started;
  S.boss.x=200; S.boss.y=115; S.boss.scale=1; S.boss.alpha=1;
  stopOldArenaTimers();
  arenaPhase="dodge"; attacks=[]; arenaBlasters=[]; arenaClickTargets=[]; arenaParticles=[]; arenaShockwaves=[];
  arenaBossMaxHP=0; ghostBossHP=0; arenaBossOriginalMaxHP=S.maxHp;
  heart.x=200;heart.y=410;heart.vx=0;heart.vy=0;
  say("Избегайте зубов дракона",S.started);
  updateHud();
  console.info("[KAIDO] Фаза 2 началась");
}
function setPhaseHp(v) {
  if(S.phase!=="combat")return;
  var old=S.hp, requested=Math.max(1,Number(v)||1);
  if(requested>=old)return;
  if(old<=1){S.hp=0;arenaBossMaxHP=0;finishBoss();return;}
  var raw=old-requested;
  var allowed=Math.max(1,Math.floor(raw*.30));
  allowed=Math.min(allowed,Math.max(1,Math.floor((old-1)*.25)));
  S.hp=Math.max(1,old-allowed);
  arenaBossMaxHP=S.hp;
  S.lastDamageAt=performance.now();
  if(S.hp<=1) finishBoss();
}
function finishBoss() {
  if(!S||S.deathDone)return;
  S.deathDone=true; S.active=false; stop("slash");
  if(typeof sfxArenaVictory==="function")sfxArenaVictory();
  if(typeof originalWin==="function")originalWin();
}
function contextOverride() {
  var base=originalContext?originalContext():null;
  if(!active()||!base)return base;
  var c=Object.assign({},base);
  c.type="kaido";
  c.getBossMaxHp=function(){return S.maxHp;};
  c.getBossHp=function(){return S.hp;};
  c.setBossMaxHp=setPhaseHp;
  c.damageBoss=function(amount){var before=S.hp;setPhaseHp(before-Math.max(1,Number(amount)||1));return before-S.hp;};
  c.getBossPosition=function(){return {x:S.boss.x,y:S.boss.y,id:"kaido",radius:42};};
  c.setPlayerHp=function(v){if(performance.now()<S.antiHealUntil)return;arenaHP=clamp(Number(v)||0,0,arenaMaxHP);};
  return c;
}
function startSlashSound(now) {
  if(now-S.slashAudioAt<900)return;
  S.slashAudioAt=now; play("slash",true);
}
function addSlash(x,y,angle,speed,size,kind) {
  S.attacks.push({x:x,y:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,size:size,kind:kind||"slash",life:0,hit:false});
}
function attackVortexSlash(now) {
  var b=S.boss; var cx=200,cy=210;
  S.attack={type:"vortexSlash",start:now,end:now+5000,cx:cx,cy:cy,angle:0,originX:b.x,originY:b.y};
  b.moveTarget=cx;b.moveUntil=now+5000;S.cooldowns.vortexSlash=now+10000;
  S.attacks.push({kind:"vortex",x:cx,y:cy,size:42,life:0,hit:false});
  startSlashSound(now);
}
function attackRoar(now) {
  S.attack={type:"roar",start:now,end:now+5000,nextShot:now};
  S.cooldowns.roar=now+7000; S.boss.shakeUntil=now+5000;
}
function attackBreath(now, special) {
  var targetX=clamp(heart.x,35,365);
  S.attack={type:"breath",start:now,end:now+(special?1100:1000),targetX:targetX,special:!!special,hit:false};
  S.boss.shakeUntil=now+1000; S.breathAt=now; play("boom",true);
}
function attackVortex(now) {
  S.attack={type:"vortex",start:now,end:now+7000,spinEnd:now+2000,cx:S.boss.x,cy:S.boss.y+45,launched:false};
  S.cooldowns.vortex=now+5000;
}
function attackGrab(now) {
  S.attack={type:"grabWarning",start:now,end:now+300,tx:heart.x,ty:heart.y};
  S.cooldowns.grab=now+10000; play("danger",true);
}
function chooseAttack(now) {
  if(S.attack)return;
  var close=Math.hypot(heart.x-S.boss.x,heart.y-S.boss.y)<105;
  var noDamage=now-(S.lastPlayerHitAt||S.started)>10000;
  if(S.attackCount===0){if(Math.random()<.5)attackVortexSlash(now);else attackRoar(now);S.attackCount++;return;}
  if(now>=(S.cooldowns.grab||0)&&Math.random()<(noDamage?.30:.10)){attackGrab(now);return;}
  var options=[];
  if(now>=(S.cooldowns.vortexSlash||0))options.push({w:20,fn:attackVortexSlash});
  if(now>=(S.cooldowns.roar||0))options.push({w:35,fn:attackRoar});
  if(now>=(S.cooldowns.breath||0))options.push({w:close?50:10,fn:attackBreath});
  if(now>=(S.cooldowns.vortex||0))options.push({w:30,fn:attackVortex});
  if(now>=(S.cooldowns.grab||0))options.push({w:noDamage?30:10,fn:attackGrab});
  if(!options.length){S.nextAttackAt=now+300;return;}
  var total=options.reduce(function(a,b){return a+b.w;},0),roll=Math.random()*total;
  for(var i=0;i<options.length;i++){roll-=options[i].w;if(roll<=0){options[i].fn(now);if(options[i].fn===attackBreath)S.cooldowns.breath=now+7000;S.attackCount++;return;}}
}
function damagePlayer(amount, antiHeal, ignoreStun) {
  if((!ignoreStun&&performance.now()<S.stunUntil)||invulnTimer>0)return;
  if(antiHeal)S.antiHealUntil=performance.now()+5000;
  var hpBefore=arenaHP;applyHit(Math.max(1,Math.floor(amount)),"АТАКА КАЙДО",false,false,null,"combat");
  if(arenaHP<hpBefore)S.lastPlayerHitAt=performance.now();
  updateHud();
}
function hitCheck(x,y,r) {
  var pr=Math.max(4,Number(heart.hitbox)||6);
  return Math.hypot(heart.x-x,heart.y-y)<r+pr;
}
function updateAttack(now,dt) {
  var a=S.attack;if(!a)return;
  if(a.type==="vortexSlash") {
    var p=(now-a.start)/1000;a.angle=p*Math.PI*2*1.15;
    S.boss.x=a.cx+Math.cos(a.angle)*52;S.boss.y=a.cy+Math.sin(a.angle)*35;S.boss.angle+=dt*8;
    if(now<a.end&&Math.floor((now-a.start)/1000)>Math.floor((now-a.start-dt*1000)/1000)) {
      for(var i=0;i<18;i++)addSlash(a.cx,a.cy,(i*20)*Math.PI/180,145,14,"slash");
      startSlashSound(now);
    }
    if(hitCheck(S.boss.x,S.boss.y,S.dragon?88:44)){var dx=heart.x-S.boss.x,dy=heart.y-S.boss.y,len=Math.hypot(dx,dy)||1;heart.vx+=dx/len*2;heart.vy+=dy/len*2;}
    if(now>=a.end){S.boss.x=a.originX;S.boss.y=a.originY;S.attack=null;S.nextAttackAt=now+350;}
  } else if(a.type==="roar") {
    S.boss.shakeUntil=a.end;
    if(now<a.end&&now>=a.nextShot){for(var j=0;j<3;j++){var spread=(j-1)*.13;addSlash(S.boss.x,S.boss.y,Math.atan2(heart.y-S.boss.y,heart.x-S.boss.x)+spread,185,21,"roar");}a.nextShot+=1000;startSlashSound(now);}
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+300;}
  } else if(a.type==="breath") {
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+400;}
    var length=Math.max(70,500-S.boss.y-30);
    var beamX=a.targetX;
    var beamStartY=S.boss.y+30;var beamT=clamp((heart.y-beamStartY)/Math.max(1,length-30),0,1);var beamXAt=S.boss.x+(beamX-S.boss.x)*beamT;
    if(!a.hit&&Math.abs(heart.x-beamXAt)<22&&heart.y>beamStartY&&heart.y<S.boss.y+length&&now<a.end){
      a.hit=true;damagePlayer(S.maxHp?arenaMaxHP*.15:15,false);S.stunUntil=now+1500;
      heart.x=beamX;heart.y=Math.min(480,S.boss.y+length-10);
    }
  } else if(a.type==="vortex") {
    if(now<a.spinEnd){S.boss.angle+=dt*8;}
    else if(!a.launched){a.launched=true;a.x=S.boss.x;a.y=S.boss.y+35;}
    else {
      var dx=heart.x-a.x,dy=heart.y-a.y,len=Math.hypot(dx,dy)||1;
      a.x+=dx/len*125*dt;a.y+=dy/len*125*dt;
      S.attacks.forEach(function(q){if((q.kind==="slash"||q.kind==="roar")&&Math.hypot(q.x-a.x,q.y-a.y)<95){q.vx+=(a.x-q.x)*dt*1.2;q.vy+=(a.y-q.y)*dt*1.2;}});
      if(hitCheck(a.x,a.y,22)){if(!a.nextDamageAt||now>=a.nextDamageAt){damagePlayer(arenaMaxHP*.03,false);a.nextDamageAt=now+1000;}S.vortexSlowUntil=now+80;}
    }
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+250;}
  } else if(a.type==="grabWarning") {
    if(now>=a.end){a.type="grabDash";a.start=now;a.end=now+350;a.tx=heart.x;a.ty=heart.y;}
  } else if(a.type==="grabDash") {
    var dx=heart.x-S.boss.x,dy=heart.y-S.boss.y,len=Math.hypot(dx,dy)||1;
    S.boss.x+=dx/len*dt*1000;S.boss.y+=dy/len*dt*1000;
    if(Math.hypot(heart.x-S.boss.x,heart.y-S.boss.y)<(S.dragon?88:44)){
      S.stunUntil=now+6000;S.biteAt=now;S.phase="bite";a.type="bite";a.end=now+1200;
      heart.x=S.boss.x;heart.y=S.boss.y;
    } else if(now>=a.end){S.attack=null;S.nextAttackAt=now+300;}
  } else if(a.type==="bite") {
    if(now>=a.end){S.phase="grabSpin";a.type="grabSpin";a.start=now;a.end=now+4000;S.boss.x=200;S.boss.y=145;}
  } else if(a.type==="grabSpin") {
    S.boss.angle+=dt*10;
    if(now>=a.end){S.phase="grabBreath";a.type="grabBreath";a.start=now;a.end=now+1000;play("boom",true);}
  } else if(a.type==="grabBreath") {
    if(now>=a.end){S.attack=null;S.phase="combat";S.nextAttackAt=now+300;}
    if(!a.hit&&now<a.end&&heart.y>190){a.hit=true;damagePlayer(arenaMaxHP*.20,false,true);}
  }
}
function updateProjectiles(now,dt) {
  for(var i=S.attacks.length-1;i>=0;i--){
    var a=S.attacks[i];a.x+=a.vx*dt;a.y+=a.vy*dt;a.life+=dt;
    if(hitCheck(a.x,a.y,a.size*.5)&&!a.hit){
      a.hit=true;damagePlayer(arenaMaxHP*.005,true);
    }
    if(a.x<-30||a.x>430||a.y<-30||a.y>530)S.attacks.splice(i,1);
  }
}
function drawPlayer() {
  ctx.save();ctx.translate(heart.x,heart.y);
  var grad=ctx.createRadialGradient(-3,-4,1,0,0,13);grad.addColorStop(0,"#ff9b9b");grad.addColorStop(1,"#a90020");
  ctx.fillStyle=grad;ctx.shadowColor="#ff334f";ctx.shadowBlur=10;
  ctx.beginPath();ctx.moveTo(0,9);ctx.bezierCurveTo(-3,6,-13,-1,-11,-8);ctx.bezierCurveTo(-9,-16,-2,-14,0,-7);ctx.bezierCurveTo(3,-15,11,-14,12,-7);ctx.bezierCurveTo(14,0,4,7,0,9);ctx.fill();ctx.restore();
}
function drawBar() {
  var x=40,y=18,w=320,h=12,p=clamp(S.hp/S.maxHp,0,1);
  ctx.save();ctx.fillStyle="#261515";ctx.fillRect(x,y,w,h);ctx.fillStyle="#e1a33a";ctx.fillRect(x,y,w*p,h);ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);
  text("КАЙДО",200,13,11,"#fff");ctx.restore();
}
function drawAttackEffects(now) {
  var a=S.attack;
  if(a&&a.type==="vortexSlash"||a&&a.type==="vortex"){
    var vx=(a.launched&&a.type==="vortex")?a.x:(a.cx||a.x||200),vy=(a.launched&&a.type==="vortex")?a.y:(a.cy||a.y||210);
    image("vortex",vx-21,vy-21,42,42,1,0);
  }
  if(a&&a.type==="breath"||a&&a.type==="grabBreath"){
    var bx=a.targetX||200,by=S.boss.y+Math.max(70,500-S.boss.y-30);
    ctx.save();ctx.strokeStyle="#ff5b16";ctx.lineWidth=42;ctx.shadowColor="#ff4a00";ctx.shadowBlur=20;ctx.beginPath();ctx.moveTo(S.boss.x,S.boss.y+30);ctx.lineTo(bx,by);ctx.stroke();ctx.strokeStyle="#fff1a0";ctx.lineWidth=13;ctx.stroke();ctx.restore();
    image("breath",S.boss.x-35,S.boss.y+10,70,Math.max(80,by-S.boss.y),.85);
  }
  S.attacks.forEach(function(q){image("slash",q.x-q.size/2,q.y-q.size/2,q.size,q.size,1,Math.atan2(q.vy,q.vx));});
  if(a&&a.type==="grabWarning"){
    ctx.save();ctx.strokeStyle="#ff1717";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(S.boss.x,S.boss.y);ctx.lineTo(heart.x,heart.y);ctx.stroke();ctx.restore();
    text("❗",S.boss.x,S.boss.y-55,32,"#ff2222");
  }
  if(a&&a.type==="bite")image("bite",S.boss.x-65,S.boss.y-55,130,110,1);
}
function render(now) {
  if(!active())return;
  canvas=canvas||document.getElementById("arenaCanvas");if(!canvas)return;
  ctx=ctx||canvas.getContext("2d");if(!ctx)return;
  var dt=Math.min(.05,Math.max(.001,(now-S.last)/1000));S.last=now;
  if(typeof tickSupers==="function")tickSupers();
  if(typeof invulnTimer!=="undefined"&&invulnTimer>0)invulnTimer--;
  if(S.phase==="combat"||S.phase==="bite"||S.phase==="grabSpin"||S.phase==="grabBreath") {
    if(now>=S.stunUntil&&S.phase==="combat")moveHeart();
    if(now>=S.nextAttackAt&&S.phase==="combat")chooseAttack(now);
    updateAttack(now,dt);updateProjectiles(now,dt);
    if(now<S.vortexSlowUntil){if(!S.vortexSpeedBase)S.vortexSpeedBase=heartSpeed;heartSpeed=S.vortexSpeedBase*.6;}
    else if(S.vortexSpeedBase){heartSpeed=S.vortexSpeedBase;S.vortexSpeedBase=0;}
    if(S.phase==="combat"&&!S.attack&&now>=(S.boss.nextMoveCheck||0)){S.boss.nextMoveCheck=now+1000;if(Math.random()<.30){S.boss.moveTarget=clamp(90+Math.random()*220,90,310);S.boss.moveUntil=now+1100;}}
  }
  if(S.phase==="fakehp") {
    S.fakeHp=Math.max(0,S.fakeHp-dt*.9);
    if(S.fakeHp<=0){arenaShake=12;if(typeof playArenaSound==="function")playArenaSound(58,"sawtooth",.22,.13);S.phase="kingLine";say("Король зверей: кто тут расшумелся. Ты?!",now);S.transitionAt=now+1400;}
  } else if(S.phase==="kingLine"&&now>=S.transitionAt) {
    S.phase="reviveLine";say("Хотел меня так легко убить?",now);S.transitionAt=now+900;
  } else if(S.phase==="reviveLine"&&now>=S.transitionAt) {
    S.phase="restoring";S.hp=0;S.restoreAt=now;
  } else if(S.phase==="restoring"&&now-S.restoreAt>=45) {
    S.hp=Math.min(S.maxHp,S.hp+10000);arenaBossMaxHP=S.hp;S.restoreAt=now;
    if(S.hp>=S.maxHp){S.phase="fall";S.dialogue="";S.transitionAt=now+1800;S.crackAt=now;S.boss.y=20;}
  } else if(S.phase==="fall") {
    S.boss.y=Math.min(140,S.boss.y+dt*550);
    if(now>=S.transitionAt){S.phase="lastWords";say("Король зверей: Последние слова?",now);S.transitionAt=now+1000;}
  } else if(S.phase==="lastWords"&&now>=S.transitionAt) {
    S.phase="transform";S.transitionAt=now+1800;S.dragon=true;
  } else if(S.phase==="transform"&&now>=S.transitionAt) {
    S.phase="combat";S.boss.scale=1.6;S.boss.x=Math.random()<.5?95:305;S.boss.y=125;S.baseHeartSpeed=heartSpeed;S.nextAttackAt=now+900;S.phraseUntil=now+1000;
  }
  if(S.boss.moveUntil&&now<S.boss.moveUntil&&S.phase==="combat"&&!S.attack){S.boss.x+=(S.boss.moveTarget-S.boss.x)*dt*2;}
  ctx.clearRect(0,0,400,500);ctx.fillStyle="#07090e";ctx.fillRect(0,0,400,500);
  ctx.strokeStyle="rgba(255,255,255,.07)";ctx.lineWidth=1;for(var x=0;x<400;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,500);ctx.stroke();}for(var y=0;y<500;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(400,y);ctx.stroke();}
  if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine") {
    ctx.fillStyle="#333";ctx.fillRect(40,40,320,12);ctx.fillStyle="#e33";ctx.fillRect(40,40,320*S.fakeHp,12);
  } else if(S.phase==="transform") {
    var transformElapsed=1800-(S.transitionAt-now);
    image("base",S.boss.x-44,S.boss.y-44,88,88,1-clamp(transformElapsed/500,0,1));
    image("dragon",S.boss.x-88,S.boss.y-88,176,176,clamp((transformElapsed-1300)/500,0,1));
    image("transform",S.boss.x-88,S.boss.y-88,176,176,1);
  } else {
    var bossKey=S.dragon?"dragon":"base",size=S.dragon?176:88;
    var drawBossX=S.boss.x+(now<(S.boss.shakeUntil||0)?(Math.random()-.5)*8:0);
    image(bossKey,drawBossX-size/2,S.boss.y-size/2,size,size,S.boss.alpha,S.boss.angle);
    if(S.crackAt&&now-S.crackAt<2000)image("crack",S.boss.x-28,S.boss.y+35,56,56,now-S.crackAt<1000?1:clamp(2-(now-S.crackAt)/1000,0,1));
  }
  drawAttackEffects(now);
  if(typeof renderSuperVisuals==="function"){ctx.save();renderSuperVisuals(ctx);ctx.restore();}
  if(typeof renderDioVisuals==="function"&&typeof _superState!=="undefined"&&(_superState.dioTimeStop>0||_superState.dioTeleportStop>0)){ctx.save();renderDioVisuals(typeof getBossContext==="function"?getBossContext():null);ctx.restore();}
  if(typeof window.MBDrawKarsBuffHud==="function")window.MBDrawKarsBuffHud(ctx,115);
  if(typeof updateTakabaConfidenceDisplay==="function")updateTakabaConfidenceDisplay();
  if(typeof drawTakabaJoke==="function")drawTakabaJoke();
  if(S.phase!=="bite"&&S.phase!=="grabSpin"&&S.phase!=="grabBreath")drawPlayer();
  if(S.phraseUntil&&now<S.phraseUntil)text("Остерегайтесь зубов дракона",200,260,17,"#ffd36a");
  if(S.phase!=="fakehp"&&S.phase!=="kingLine"&&S.phase!=="reviveLine")drawBar();
  if(S.dialogue&&now-S.dialogueAt<5000) {
    var shown=Math.min(S.dialogue.length,Math.floor((now-S.dialogueAt)/20));
    if(shown>S.dialogueIndex){S.dialogueIndex=shown;if(typeof playArenaSound==="function")playArenaSound(720,"square",0.025,0.008);}
    ctx.save();ctx.fillStyle="rgba(0,0,0,.82)";ctx.fillRect(20,60,360,42);ctx.strokeStyle="#d3a85d";ctx.strokeRect(20,60,360,42);
    text(S.dialogue.slice(0,shown),200,86,13,"#fff");ctx.restore();
  }
  if(now<S.antiHealUntil)text("АНТИХИЛ "+Math.ceil((S.antiHealUntil-now)/1000)+"с",200,420,12,"#ff7777");
  if(now<S.stunUntil)text("ОГЛУШЕНИЕ",200,400,12,"#ff7777");
  updateHud();
  if(active())requestAnimationFrame(render);
}
function click(ev) {
  if(!active())return;
  if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine"||S.phase==="fall"||S.phase==="lastWords") {
    if(S.phase==="fakehp"){S.fakeHp=0;return;}
    if(S.phase==="kingLine"){S.transitionAt=performance.now();return;}
    if(S.phase==="reviveLine"){S.transitionAt=performance.now();return;}
  }
}
function install() {
  loadMedia();
  originalRender=window.renderArena;originalWin=window.winArena;originalContext=window.getBossContext;
  var oldRegen=window.tickWhitebeardRegen; if(oldRegen)window.tickWhitebeardRegen=function(){if(active()&&performance.now()<S.antiHealUntil)return;return oldRegen.apply(this,arguments);};
  var oldArenaRegen=window.tickWhitebeardRegenArena; if(oldArenaRegen)window.tickWhitebeardRegenArena=function(){if(active()&&performance.now()<S.antiHealUntil)return;return oldArenaRegen.apply(this,arguments);};
  window.renderArena=function(){if(active()){render(performance.now());return;}if(originalRender)return originalRender();};
  window.winArena=function(){if(arenaActive&&arenaCurrentWave===750&&!(S&&S.active)){beginPhase2();return;}if(active()){finishBoss();return;}if(originalWin)return originalWin();};
  window.getBossContext=contextOverride;
  var oldStart=window.startArena;
  var oldStop=window.stopArena;
  if(oldStop)window.stopArena=function(){setSkillControlsLocked(false);S=null;return oldStop.apply(this,arguments);};
  var oldToggle=window.toggleSuper;
  if(oldToggle)window.toggleSuper=function(){if(arenaActive&&arenaCurrentWave===750&&!(S&&S.active))return;if(active()&&performance.now()<S.stunUntil)return;return oldToggle.apply(this,arguments);};
  if(oldStart)window.startArena=function(w){var r=oldStart.apply(this,arguments);if(Number(w)===750){S=null;setSkillControlsLocked(true);var n=document.getElementById("arenaBossName");if(n)n.innerText="МОЛОДОЙ КАЙДО · Избегайте зубов дракона";}return r;};
  var c=document.getElementById("arenaCanvas");
  if(c){c.addEventListener("click",click);c.addEventListener("touchend",function(e){if(!active())return;if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine")click(e);},{passive:true});}
  document.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target.closest("[data-mb-skill-slot],.btn-super,#whitebeardSkillBtn,#antiSpiralVoidSkillBtn,#gurrenToggleBtn,#gurrenBackBtn,#gurrenDrillBtn"):null;if(!t)return;var phase1=arenaActive&&arenaCurrentWave===750&&!(S&&S.active);var stunned=active()&&performance.now()<S.stunUntil;if(phase1||stunned){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}},true);
  window.addEventListener("keydown",function(e){if(active()&&performance.now()<S.stunUntil){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}},true);
  console.info("[KAIDO] Beta module loaded");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);else install();
window.MBKaidoIsActive=active;
window.MBKaidoBeginPhase2=beginPhase2;
})();
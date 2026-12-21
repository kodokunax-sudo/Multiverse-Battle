/* Молодой Кайдо: фаза 2 — самостоятельная арена. Фаза 1 остаётся классической. */
(function () {
"use strict";
var S = null, images = {}, sounds = {}, originalWin = null, frameId = null;
var touchId = null, touchPoint = null, controlsLocked = null;
var canvas = null, ctx = null, backgroundCanvas = null;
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
    active:false, phase:"", started:0, last:0, now:0, player:{x:200,y:410,size:14,hitbox:4,vx:0,vy:0,hp:1,maxHp:1,speed:1.2,invulnUntil:0}, bullets:[], nextShotAt:0, particles:[], texts:[], rings:[], shake:0, flash:0, flashColor:"#fff", boss:{x:200,y:112,angle:0,scale:1,alpha:1,moveUntil:0,moveTarget:200},
    hp:0,maxHp:0, playerAttackDamage:0, bgParticles:[], fakeHp:1, dialogue:"", dialogueAt:0, dialogueIndex:0, transitionAt:0,
    attack:null, attacks:[], nextAttackAt:0, cooldowns:{}, antiHealUntil:0, stunUntil:0,
    playerHpLast:0, slashAudioAt:0, dragon:false, invulnerable:false, biteAt:0, breathAt:0,
    lastDamageAt:0, attackCount:0, deathDone:false, clickCount:0, movePhase:0
  };
}
function active(){return !!(S&&S.active);}
function combat(){return active()&&S.phase==="combat";}
function locked(){return active()&&(!combat()||S.now<S.stunUntil);}
function phaseOne(){return typeof arenaActive!=="undefined"&&arenaActive&&arenaCurrentWave===750&&!window.__mbGERTrainingMode&&!window.__mbJoystickTrainingMode;}
function player(){return S.player;}
function bossRadius(){return S.dragon?88:44;}
function clampPlayer(){
  var p=player(), r=Math.max(4,p.size);
  p.x=clamp(p.x,r,400-r);p.y=clamp(p.y,32+r,478-r);
}
function freezePlayer(){
  return typeof _superState!=="undefined"&&(_superState.takabaTimeStop||_superState.garouTimeStop||_superState.usoppStunTimer>0||(_superState.dioTimeStopWindupUntil||0)>performance.now());
}
function freezeBoss(){
  return (typeof window.isDioTimeStopped==="function"&&window.isDioTimeStopped())||
    (typeof _superState!=="undefined"&&(_superState.dioTimeStop>0||_superState.dioTeleportStop>0||_superState.garouTimeStop||_superState.takabaTimeStop||_superState.usoppStunTimer>0));
}
function say(value, now){S.dialogue=value;S.dialogueAt=now;S.dialogueIndex=0;}
function updateHud() {
  if(!active())return;
  var name=document.getElementById("arenaBossName");
  if(name) name.innerText="МОЛОДОЙ КАЙДО · "+(S.dragon?"ДРАКОНЬЯ ФОРМА":"ВТОРАЯ ФАЗА");
  var timer=document.getElementById("arenaTimer"); if(timer) timer.innerText="∞";
  var hp=document.getElementById("arenaHP"); if(hp) hp.innerText=Math.max(0,Math.ceil(player().hp));
  var speed=document.getElementById("arenaSpeedDisplay");if(speed)speed.innerText=player().speed.toFixed(2);
}
function setSkillControlsLocked(locked){if(controlsLocked===locked)return;controlsLocked=locked;["superBtn","superBtn2","superBtnDeactivate","whitebeardSkillBtn","antiSpiralVoidSkillBtn","gurrenToggleBtn","gurrenBackBtn","gurrenDrillBtn"].forEach(function(id){var el=document.getElementById(id);if(!el)return;el.style.opacity=locked?".35":"";el.style.pointerEvents=locked?"none":"";});}
function beginPhase2() {
  if(active()||!phaseOne())return;
  canvas=document.getElementById("arenaCanvas");if(!canvas)return;
  ctx=canvas.getContext("2d");if(!ctx)return;
  var inheritedHp=Math.max(1,Number(arenaHP)||1), inheritedMax=Math.max(1,Number(arenaMaxHP)||1);
  var inheritedSize=heart.size, inheritedHitbox=heart.hitbox, inheritedSpeed=heartSpeed;
  var bossMax=Math.max(1000,Number(arenaBossOriginalMaxHP)||133035);
  // Снимаем обычный цикл, но не закрываем overlay и не завершаем бой.
  if(!window.MBReleaseArenaForKaido||!window.MBReleaseArenaForKaido())return;
  S=makeState();S.active=true;S.phase="fakehp";S.started=performance.now();S.last=S.started;S.now=S.started;
  S.maxHp=bossMax;S.hp=0;S.playerAttackDamage=Math.max(1,Math.round(S.maxHp*0.03));S.fakeHp=1;S.lastPlayerHitAt=S.started;
  createBackgroundCache();
  S.player.hp=Math.min(inheritedHp,inheritedMax);S.player.maxHp=inheritedMax;
  S.player.size=inheritedSize;S.player.hitbox=inheritedHitbox;S.player.speed=inheritedSpeed;
  S.boss.x=200;S.boss.y=115;
  say("Избегайте зубов дракона",S.started);
  bindInput();setSkillControlsLocked(true);
  if(typeof initSuperState==="function")initSuperState();
  updateHud();frameId=requestAnimationFrame(render);
  console.info("[KAIDO] Самостоятельная фаза 2 началась");
}
function stopFight() {
  if(frameId!==null){cancelAnimationFrame(frameId);frameId=null;}
  unbindInput();Object.keys(sounds).forEach(stop);
  if(S)S.active=false;
  S=null;setSkillControlsLocked(false);
  if(window._uniqueSuperBossId==="kaido")window._uniqueSuperBossId=null;
}
function setPhaseHp(v) {
  // Урон навыков карточки: Кайдо поглощает 70%, а один навык не снимает больше 25% текущего HP.
  if(!combat())return 0;
  var old=S.hp, requested=Math.max(0,Number(v)||0);
  if(requested>=old)return 0;
  var raw=old-requested;
  var allowed=Math.min(Math.max(1,Math.floor(raw*.30)),Math.max(1,Math.floor((old-1)*.25)));
  S.hp=Math.max(0,old-allowed);
  S.lastDamageAt=S.now;
  var dealt=old-S.hp;
  if(S.hp<=1){S.hp=0;S.phase="won";} // Завершение в цикле, не внутри callback SUPER.
  return dealt;
}
function dealPlayerAttackDamage(amount) {
  // Обычная атака игрока наносит фиксированное число HP, а не процент от остатка босса.
  if(!combat())return 0;
  var old=S.hp, damage=Math.max(0,Math.floor(Number(amount)||0));
  if(damage<=0)return 0;
  var dealt=Math.min(old,damage);
  S.hp=Math.max(0,old-dealt);
  S.lastDamageAt=S.now;
  if(S.hp<=0){S.hp=0;S.phase="won";}
  return dealt;
}
function finishBoss() {
  if(!active()||S.deathDone)return;
  S.deathDone=true;
  if(typeof sfxArenaVictory==="function")sfxArenaVictory();
  if(typeof originalWin==="function")originalWin();
  else stopFight();
}
function finishLoss(){
  if(!active()||S.deathDone)return;
  S.deathDone=true;
  if(typeof resetAllCooldowns==="function")resetAllCooldowns();
  if(typeof sfxArenaDeath==="function")sfxArenaDeath();
  if(typeof stopArena==="function")stopArena();else stopFight();
  if(window.__mbBossTestMode&&typeof window.MBBossTestFinish==="function"){window.MBBossTestFinish("loss",true);return;}
  if(typeof playerHp!=="undefined")playerHp=0;
  if(typeof defeat==="function")defeat();
}
function setPlayerHp(v){
  if(!active())return;
  var p=player();v=clamp(Number(v)||0,0,p.maxHp);
  if(v>p.hp&&S.now<S.antiHealUntil)return;
  p.hp=v;
}
function context(){
  if(!active())return null;
  var state=S,p=state.player;
  return {
    type:"kaido",
    getHeartX:function(){return p.x;},setHeartX:function(v){p.x=v;},
    getHeartY:function(){return p.y;},setHeartY:function(v){p.y=v;},
    getHeartSize:function(){return p.size;},setHeartSize:function(v){p.size=Math.max(4,Number(v)||14);},
    getHeartHitbox:function(){return p.hitbox;},setHeartHitbox:function(v){p.hitbox=Math.max(2,Number(v)||4);},
    getHeartSpeed:function(){return p.speed;},setHeartSpeed:function(v){p.speed=Math.max(.1,Number(v)||1.2);},
    getAttacks:function(){return state.attacks;},getBlasters:function(){return [];},
    getParticles:function(){return state.particles;},getShockwaves:function(){return state.rings;},
    getBossMaxHp:function(){return state.maxHp;},getBossHp:function(){return state.hp;},
    setBossMaxHp:function(v){if(S===state)setPhaseHp(v);},
    damageBoss:function(amount){return S===state?setPhaseHp(state.hp-Math.max(0,Number(amount)||0)):0;},
    getBossPosition:function(){return {x:state.boss.x,y:state.boss.y,id:"kaido",radius:state.dragon?88:44};},
    getPlayerHp:function(){return p.hp;},getPlayerMaxHp:function(){return p.maxHp;},
    setPlayerHp:function(v){if(S===state)setPlayerHp(v);},
    addShake:function(v){state.shake=Math.max(state.shake,Number(v)||0);},
    addFlash:function(v,c){state.flash=Math.max(state.flash,Number(v)||0);if(c)state.flashColor=c;},
    addFlashWhite:function(v){state.flash=Math.max(state.flash,Number(v)||0);state.flashColor="#fff";},
    spawnFloatingText:function(x,y,t,c){state.texts.push({x:x,y:y,text:t,color:c||"#fff",life:0.8});},
    playSound:function(f,t,d,v){if(typeof playArenaSound==="function")playArenaSound(f,t,d,v);},
    addShockwave:function(x,y,c,speed,life,width){state.rings.push({x:x,y:y,r:5,color:c||"#fff",speed:Math.min(800,Number(speed)||180),life:Math.min(1,Number(life)||.45),width:Math.min(10,Number(width)||2)});},
    clampHeart:function(){if(S===state)clampPlayer();},isDodgePhase:function(){return combat();}
  };
}

function startSlashSound(now) {
  if(now-S.slashAudioAt<900)return;
  S.slashAudioAt=now; play("slash",true);
}
function addSlash(x,y,angle,speed,size,kind) {
  S.attacks.push({x:x,y:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,size:size,type:kind||"slash",kind:kind||"slash",life:0,hit:false});
}
function attackVortexSlash(now) {
  var b=S.boss; var cx=200,cy=210;
  S.attack={type:"vortexSlash",start:now,end:now+5000,cx:cx,cy:cy,angle:0,originX:b.x,originY:b.y};
  b.moveTarget=cx;b.moveUntil=now+5000;S.cooldowns.vortexSlash=now+10000;
  startSlashSound(now);
}
function attackRoar(now) {
  S.attack={type:"roar",start:now,end:now+5000,nextShot:now};
  S.cooldowns.roar=now+7000; S.boss.shakeUntil=now+5000;
}
function attackBreath(now, special) {
  var targetX=clamp(player().x,35,365);
  S.attack={type:"breath",start:now,end:now+(special?1100:1000),targetX:targetX,special:!!special,hit:false};
  S.boss.shakeUntil=now+1000; S.breathAt=now; play("boom",true);
}
function attackVortex(now) {
  S.attack={type:"vortex",start:now,end:now+7000,spinEnd:now+2000,cx:S.boss.x,cy:S.boss.y+45,launched:false};
  S.cooldowns.vortex=now+5000;
}
function attackGrab(now) {
  S.attack={type:"grabWarning",start:now,end:now+300,tx:player().x,ty:player().y};
  S.cooldowns.grab=now+10000; play("danger",true);
}
function chooseAttack(now) {
  if(S.attack)return;
  var close=Math.hypot(player().x-S.boss.x,player().y-S.boss.y)<105;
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
function damagePlayer(amount, antiHeal, ignoreStun, source) {
  if(!active()||(!ignoreStun&&S.now<S.stunUntil)||S.now<player().invulnUntil)return false;
  var p=player(),dmg=Math.max(1,Math.floor(amount));
  if(window.__mbBossTestMode&&typeof window.MBBossTestModifyIncomingDamage==="function"){dmg=window.MBBossTestModifyIncomingDamage(dmg,"kaido");if(dmg<=0)return false;}
  if(typeof window.MBGurrenArkCoverDamage==="function"&&window.MBGurrenArkCoverDamage(dmg))return false;
  if(typeof window.MBGurrenIsBurrowed==="function"&&window.MBGurrenIsBurrowed())return false;
  if(typeof _superState!=="undefined"){
    var st=_superState;
    if(st.usoppInvuln||st.garouInvulnTimer>0||st.dandyInvuln)return false;
    if(st.nikaActive)dmg*=.6;if(st.kaidoDmgReduction)dmg*=.7;if(st.garpHakiActive)dmg*=.4;
    if(st.dandyShield&&st.dandyShield.timer>0)dmg*=st.dandyShield.mult;
    if(st.dandyVulnerable&&st.dandyVulnerable.timer>0)dmg*=st.dandyVulnerable.mult;
    if(st.markBuffActive&&st.markDmgReduction>1)dmg/=st.markDmgReduction;
  }
  if(typeof applyWhitebeardPassiveReduction==="function")dmg=applyWhitebeardPassiveReduction(dmg);
  if(typeof getTakabaCombatModifiers==="function")dmg*=getTakabaCombatModifiers().damageTakenMult;
  if(typeof window.MBGurrenReduceIncomingDamage==="function")dmg=window.MBGurrenReduceIncomingDamage(dmg);
  if(typeof window.gojoTryNegateIncoming==="function"&&window.gojoTryNegateIncoming(dmg,"kaido"))return false;
  if(typeof window.MBGERTryNullifyDamage==="function"&&window.MBGERTryNullifyDamage(dmg,source||null,"combat"))return false;
  if(typeof window.MBKarsProcessIncomingDamage==="function")dmg=window.MBKarsProcessIncomingDamage(dmg);
  if(!(dmg>0))return false;
  dmg=Math.max(1,Math.floor(dmg));p.hp=Math.max(0,p.hp-dmg);p.invulnUntil=S.now+750;
  if(antiHeal)S.antiHealUntil=S.now+5000;
  S.lastPlayerHitAt=S.now;S.shake=8;S.flash=6;S.flashColor="#ff4444";
  if(typeof onTakabaDamageTaken==="function")onTakabaDamageTaken(dmg);
  context().spawnFloatingText(p.x,p.y-20,"-"+dmg,"#ff6666");
  if(typeof sfxArenaHit==="function")sfxArenaHit();
  if(p.hp<=0){
    if(typeof _superState!=="undefined"&&_superState.dandyAutoRevive){_superState.dandyAutoRevive=false;p.hp=Math.ceil(p.maxHp*.5);}
    else if(typeof window.MBTryMarkResurrection==="function"){var restored=window.MBTryMarkResurrection(p.maxHp);if(restored>0)p.hp=restored;}
    if(p.hp<=0)S.phase="lost";
  }
  updateHud();return true;
}
function hitCheck(x,y,r) {
  var p=player();
  if(typeof window.MBGurrenHitboxTouchesCircle==="function")return window.MBGurrenHitboxTouchesCircle(p.x,p.y,x,y,r,p.hitbox);
  return Math.hypot(p.x-x,p.y-y)<r+Math.max(4,p.hitbox);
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
    if(hitCheck(S.boss.x,S.boss.y,S.dragon?88:44)){var dx=player().x-S.boss.x,dy=player().y-S.boss.y,len=Math.hypot(dx,dy)||1;player().vx+=dx/len*2;player().vy+=dy/len*2;}
    if(now>=a.end){S.boss.x=a.originX;S.boss.y=a.originY;S.attack=null;S.nextAttackAt=now+350;}
  } else if(a.type==="roar") {
    S.boss.shakeUntil=a.end;
    if(now<a.end&&now>=a.nextShot){for(var j=0;j<3;j++){var spread=(j-1)*.13;addSlash(S.boss.x,S.boss.y,Math.atan2(player().y-S.boss.y,player().x-S.boss.x)+spread,185,21,"roar");}a.nextShot+=1000;startSlashSound(now);}
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+300;}
  } else if(a.type==="breath") {
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+400;}
    var length=Math.max(70,500-S.boss.y-30);
    var beamX=a.targetX;
    var beamStartY=S.boss.y+30;var beamT=clamp((player().y-beamStartY)/Math.max(1,length-30),0,1);var beamXAt=S.boss.x+(beamX-S.boss.x)*beamT;
    if(!a.hit&&Math.abs(player().x-beamXAt)<22&&player().y>beamStartY&&player().y<S.boss.y+length&&now<a.end){
      a.hit=true;damagePlayer(S.maxHp?player().maxHp*.15:15,false);S.stunUntil=now+1500;
      player().x=beamX;player().y=Math.min(480,S.boss.y+length-10);
    }
  } else if(a.type==="vortex") {
    if(now<a.spinEnd){S.boss.angle+=dt*8;}
    else if(!a.launched){a.launched=true;a.x=S.boss.x;a.y=S.boss.y+35;}
    else {
      var dx=player().x-a.x,dy=player().y-a.y,len=Math.hypot(dx,dy)||1;
      a.x+=dx/len*125*dt;a.y+=dy/len*125*dt;
      S.attacks.forEach(function(q){if((q.kind==="slash"||q.kind==="roar")&&Math.hypot(q.x-a.x,q.y-a.y)<95){q.vx+=(a.x-q.x)*dt*1.2;q.vy+=(a.y-q.y)*dt*1.2;}});
      if(hitCheck(a.x,a.y,22)){if(!a.nextDamageAt||now>=a.nextDamageAt){damagePlayer(player().maxHp*.03,false);a.nextDamageAt=now+1000;}S.vortexSlowUntil=now+80;}
    }
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+250;}
  } else if(a.type==="grabWarning") {
    if(now>=a.end){a.type="grabDash";a.start=now;a.end=now+350;a.tx=player().x;a.ty=player().y;}
  } else if(a.type==="grabDash") {
    var dx=player().x-S.boss.x,dy=player().y-S.boss.y,len=Math.hypot(dx,dy)||1;
    S.boss.x+=dx/len*dt*1000;S.boss.y+=dy/len*dt*1000;
    if(Math.hypot(player().x-S.boss.x,player().y-S.boss.y)<(S.dragon?88:44)){
      S.stunUntil=now+6000;S.biteAt=now;S.phase="bite";a.type="bite";a.end=now+1200;
      player().x=S.boss.x;player().y=S.boss.y;
    } else if(now>=a.end){S.attack=null;S.nextAttackAt=now+300;}
  } else if(a.type==="bite") {
    if(now>=a.end){S.phase="grabSpin";a.type="grabSpin";a.start=now;a.end=now+4000;S.boss.x=200;S.boss.y=145;}
  } else if(a.type==="grabSpin") {
    S.boss.angle+=dt*10;
    if(now>=a.end){S.phase="grabBreath";a.type="grabBreath";a.start=now;a.end=now+1000;player().x=200;player().y=420;play("boom",true);}
  } else if(a.type==="grabBreath") {
    if(now>=a.end){S.attack=null;if(S.phase!=="lost")S.phase="combat";S.nextAttackAt=now+300;}
    if(!a.hit&&now<a.end&&player().y>190){a.hit=true;damagePlayer(player().maxHp*.20,false,true);}
  }
}
function updateProjectiles(now,dt) {
  for(var i=S.attacks.length-1;i>=0;i--){
    var a=S.attacks[i];a.x+=(Number(a.vx)||0)*dt;a.y+=(Number(a.vy)||0)*dt;a.life+=dt;
    if(hitCheck(a.x,a.y,a.size*.5)&&!a.hit){
      a.hit=true;damagePlayer(player().maxHp*.005,true,false,a);
    }
    if(a.hit||a.life>12||a.x<-30||a.x>430||a.y<-30||a.y>530)S.attacks.splice(i,1);
  }
}
function movePlayer(dt) {
  var p=player(),mx=0,my=0,j=window._joystick;
  if(j&&j.enabled&&j.active){mx=Number(j.vectorX)||0;my=Number(j.vectorY)||0;}
  else if(touchPoint){mx=(touchPoint.x-p.x)/15;my=(touchPoint.y-p.y)/15;}
  if(typeof keys!=="undefined"){mx+=(keys.d||keys.right?1:0)-(keys.a||keys.left?1:0);my+=(keys.s||keys.down?1:0)-(keys.w||keys.up?1:0);}
  if(typeof _superState!=="undefined"&&_superState.invertControls){mx=-mx;my=-my;}
  var len=Math.max(1,Math.hypot(mx,my)),slow=S.now<S.vortexSlowUntil?.6:1;
  p.x+=mx/len*p.speed*60*dt*slow+p.vx*60*dt;p.y+=my/len*p.speed*60*dt*slow+p.vy*60*dt;
  p.vx*=Math.pow(.92,60*dt);p.vy*=Math.pow(.92,60*dt);clampPlayer();
}
function drawPlayer() {
  var p=player();
  if(p.invulnUntil>S.now&&Math.floor((p.invulnUntil-S.now)/65)%2===0)return;
  ctx.save();ctx.translate(p.x,p.y);
  if(typeof _superState!=="undefined"&&_superState.gurrenTransformed){
    var scale=typeof window.MBGurrenGetTransformScale==="function"?window.MBGurrenGetTransformScale():1.5;
    var level=typeof window.MBGurrenGetActiveLevel==="function"?window.MBGurrenGetActiveLevel():1;
    if(level===2&&typeof window.MBDrawGurrenForm2Model==="function"){window.MBDrawGurrenForm2Model(ctx,0,0,p.size,scale,0);ctx.restore();return;}
    if(level===1&&typeof window.MBDrawGurrenForm1Model==="function"&&window.MBDrawGurrenForm1Model(ctx,0,0,p.size,scale,0)){ctx.restore();return;}
  }
  var name=typeof getSecretHeartMainCardName==="function"?getSecretHeartMainCardName():"";
  if(!(typeof drawSecretHeartTexture==="function"&&drawSecretHeartTexture(ctx,0,0,p.size,name,{rotation:0,damaged:p.invulnUntil>S.now}))){
    ctx.scale(p.size/14,p.size/14);
    var grad=ctx.createRadialGradient(-3,-4,1,0,0,13);grad.addColorStop(0,"#ff9b9b");grad.addColorStop(1,"#a90020");
    ctx.fillStyle=grad;ctx.shadowColor="#ff334f";ctx.shadowBlur=10;
    ctx.beginPath();ctx.moveTo(0,9);ctx.bezierCurveTo(-3,6,-13,-1,-11,-8);ctx.bezierCurveTo(-9,-16,-2,-14,0,-7);ctx.bezierCurveTo(3,-15,11,-14,12,-7);ctx.bezierCurveTo(14,0,4,7,0,9);ctx.fill();
  }
  if(typeof window.MBDrawGurrenHeadDrill==="function")window.MBDrawGurrenHeadDrill(ctx,0,0,1);
  ctx.restore();
}
function bar(x,y,w,h,value,max,color,label){
  ctx.save();ctx.fillStyle="#261515";ctx.fillRect(x,y,w,h);ctx.fillStyle=color;
  ctx.fillRect(x,y,w*clamp(value/Math.max(1,max),0,1),h);
  ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);
  text(label+"  "+Math.ceil(value)+" / "+Math.ceil(max),x+w/2,y+h-3,10,"#fff");ctx.restore();
}
function drawBar() {bar(20,8,360,14,S.hp,S.maxHp,"#e1a33a","КАЙДО");}
function drawPlayerBar(){var p=player();bar(20,480,360,12,p.hp,p.maxHp,"#27bc67","HP");}
// Базовая автоатака наносит фиксированные 3% максимального HP Кайдо за попадание.
function shootPlayer(now,dt){
  var p=player();
  if(combat()&&!freezePlayer()&&now>=S.stunUntil&&now>=S.nextShotAt){
    S.nextShotAt=now+240;
    var dmg=Math.max(1,Math.floor(Number(S.playerAttackDamage)||1));
    if(typeof _superState!=="undefined"){
      var st=_superState;
      if(st.nikaActive)dmg*=st.nikaDmgMult||1;if(st.dekusActive)dmg*=st.dekusDmgMult||1;
      if(st.allmightBuffTimer>0)dmg*=st.allmightDmgMult||1;if(st.kaidoBuffActive)dmg*=st.kaidoDmgBonus||1;
      if(st.dandyDmgBuff&&st.dandyDmgBuff.timer>0)dmg*=st.dandyDmgBuff.mult||1;
      if(st.markBuffActive)dmg*=st.markDmgBonus||1;if(st.garpHakiActive)dmg*=1.25;
      if(st.allmightDebuffActive)dmg*=st.allmightDebuffDmgMult||1;
    }
    if(typeof window.MBKarsApplyDamageBonus==="function")dmg=window.MBKarsApplyDamageBonus(dmg);
    dmg=Math.max(1,Math.floor(dmg));
    if(window.__mbBossTestMode&&typeof window.MBBossTestModifyOutgoingDamage==="function")dmg=window.MBBossTestModifyOutgoingDamage(dmg,1);
    if(dmg>0)S.bullets.push({x:p.x,y:p.y-10,damage:dmg,life:0});
  }
  for(var i=S.bullets.length-1;i>=0;i--){
    var b=S.bullets[i],oldY=b.y;b.y-=480*dt;b.life+=dt;
    if(combat()&&Math.abs(b.x-S.boss.x)<=bossRadius()&&oldY>=S.boss.y-bossRadius()&&b.y<=S.boss.y+bossRadius()){
      dealPlayerAttackDamage(b.damage);S.bullets.splice(i,1);
    }else if(b.y<0||b.life>2)S.bullets.splice(i,1);
  }
}
function createBackgroundCache() {
  try {
    if(!backgroundCanvas)backgroundCanvas=document.createElement("canvas");
    backgroundCanvas.width=400;backgroundCanvas.height=500;
    var b=backgroundCanvas.getContext("2d");
    if(!b)return false;
    var gradient=b.createLinearGradient(0,0,0,500);
    gradient.addColorStop(0,"#080b16");
    gradient.addColorStop(0.52,"#030711");
    gradient.addColorStop(1,"#020309");
    b.fillStyle=gradient;b.fillRect(0,0,400,500);

    // Тёплая дымка над ареной, в едином стиле с классической ареной игры.
    var haze=b.createRadialGradient(200,150,8,200,150,300);
    haze.addColorStop(0,"rgba(135,78,35,.15)");
    haze.addColorStop(.55,"rgba(70,43,34,.06)");
    haze.addColorStop(1,"rgba(0,0,0,0)");
    b.fillStyle=haze;b.fillRect(0,0,400,500);

    b.save();b.strokeStyle="rgba(255,255,255,.025)";b.lineWidth=1;
    for(var x=25;x<400;x+=25){b.beginPath();b.moveTo(x,0);b.lineTo(x,500);b.stroke();}
    for(var y=25;y<500;y+=25){b.beginPath();b.moveTo(0,y);b.lineTo(400,y);b.stroke();}
    b.restore();

    b.strokeStyle="rgba(218,174,112,.42)";b.lineWidth=2;b.strokeRect(2,2,396,496);
    return true;
  } catch(e) {
    console.warn("[KAIDO] Не удалось создать кэш фона:",e);
    backgroundCanvas=null;
    return false;
  }
}
function drawArenaBackground(now,dt) {
  ctx.clearRect(0,0,400,500);
  if(backgroundCanvas)ctx.drawImage(backgroundCanvas,0,0);
  else {ctx.fillStyle="#03030b";ctx.fillRect(0,0,400,500);}

  var reduced=false;
  try {reduced=typeof window.MBShouldReduceBossEffects==="function"&&window.MBShouldReduceBossEffects();} catch(e) {}
  var limit=reduced?8:25;
  while(S.bgParticles.length<limit) {
    S.bgParticles.push({
      x:Math.random()*400,y:Math.random()*500,
      speed:7+Math.random()*12,drift:(Math.random()-.5)*5,
      size:1+Math.random()*1.3,alpha:.07+Math.random()*.12,
      phase:Math.random()*Math.PI*2,
      tint:Math.random()<.22?"#e9bd7a":"#dce7ff"
    });
  }
  if(S.bgParticles.length>limit)S.bgParticles.length=limit;

  ctx.save();
  for(var i=0;i<S.bgParticles.length;i++) {
    var p=S.bgParticles[i];
    p.y+=p.speed*dt;p.x+=p.drift*dt;
    if(p.y>503){p.y=-3;p.x=Math.random()*400;}
    if(p.x<-3)p.x=403;else if(p.x>403)p.x=-3;
    ctx.globalAlpha=p.alpha*(.72+.28*Math.abs(Math.sin(now*.001+p.phase)));
    ctx.fillStyle=p.tint;ctx.fillRect(p.x,p.y,p.size,p.size);
  }
  ctx.globalAlpha=1;ctx.restore();
}
function drawOwnEffects(dt){
  var i,q;
  for(i=S.bullets.length-1;i>=0;i--){q=S.bullets[i];ctx.fillStyle="#ffeaa1";ctx.fillRect(q.x-2,q.y-7,4,12);}
  for(i=S.particles.length-1;i>=0;i--){q=S.particles[i];q.life-=dt*60;if(q.life<=0){S.particles.splice(i,1);continue;}q.x+=(Number(q.vx)||0)*dt*60;q.y+=(Number(q.vy)||0)*dt*60;ctx.fillStyle=q.color||"#fff";ctx.fillRect(q.x,q.y,q.size||3,q.size||3);}
  for(i=S.texts.length-1;i>=0;i--){q=S.texts[i];q.life-=dt;if(q.life<=0){S.texts.splice(i,1);continue;}q.y-=35*dt;text(q.text,q.x,q.y,12,q.color);}
  for(i=S.rings.length-1;i>=0;i--){q=S.rings[i];q.life-=dt;q.r+=q.speed*dt;if(q.life<=0){S.rings.splice(i,1);continue;}ctx.save();ctx.strokeStyle=q.color;ctx.globalAlpha=Math.min(1,q.life*2);ctx.lineWidth=q.width;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.stroke();ctx.restore();}
  if(S.flash>0){ctx.save();ctx.globalAlpha=Math.min(.25,S.flash/40);ctx.fillStyle=S.flashColor;ctx.fillRect(0,0,400,500);ctx.restore();S.flash=Math.max(0,S.flash-dt*60);}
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
  S.attacks.forEach(function(q){if(!image("slash",q.x-q.size/2,q.y-q.size/2,q.size,q.size,1,Math.atan2(q.vy,q.vx))){ctx.fillStyle="#ffcc66";ctx.beginPath();ctx.arc(q.x,q.y,q.size/2,0,Math.PI*2);ctx.fill();}});
  if(a&&a.type==="grabWarning"){
    ctx.save();ctx.strokeStyle="#ff1717";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(S.boss.x,S.boss.y);ctx.lineTo(player().x,player().y);ctx.stroke();ctx.restore();
    text("❗",S.boss.x,S.boss.y-55,32,"#ff2222");
  }
  if(a&&a.type==="bite")image("bite",S.boss.x-65,S.boss.y-55,130,110,1);
}
function render(timestamp) {
  frameId=null;if(!active())return;
  var dt=Math.min(.05,Math.max(.001,(timestamp-S.last)/1000));S.last=timestamp;
  if(typeof tickSupers==="function"){try{tickSupers();}catch(e){console.error("[KAIDO] SUPER",e);}}
  if(!active())return;
  if(S.phase==="won"){finishBoss();return;}
  if(S.phase==="lost"||player().hp<=0){finishLoss();return;}
  var fighting=["combat","bite","grabSpin","grabBreath"].indexOf(S.phase)>=0;
  var frozen=fighting&&freezeBoss();
  if(!frozen)S.now+=dt*1000;
  var now=S.now;
  if(fighting){
    if(combat()&&now>=S.stunUntil&&!freezePlayer())movePlayer(dt);
    if(!frozen){
      if(now>=S.nextAttackAt&&combat())chooseAttack(now);
      updateAttack(now,dt);
      if(S.phase!=="lost")updateProjectiles(now,dt);
      if(combat()&&!S.attack&&now>=(S.boss.nextMoveCheck||0)){S.boss.nextMoveCheck=now+1000;if(Math.random()<.30){S.boss.moveTarget=clamp(90+Math.random()*220,90,310);S.boss.moveUntil=now+1100;}}
    }
    if(S.phase!=="lost")shootPlayer(now,dt);
  }
  if(S.phase==="won"){finishBoss();return;}
  if(S.phase==="lost"){finishLoss();return;}

  if(S.phase==="fakehp") {
    S.fakeHp=Math.max(0,S.fakeHp-dt*.9);
    if(S.fakeHp<=0){S.shake=12;if(typeof playArenaSound==="function")playArenaSound(58,"sawtooth",.22,.13);S.phase="kingLine";say("Король зверей: кто тут расшумелся. Ты?!",now);S.transitionAt=now+1400;}
  } else if(S.phase==="kingLine"&&now>=S.transitionAt) {
    S.phase="reviveLine";say("Хотел меня так легко убить?",now);S.transitionAt=now+900;
  } else if(S.phase==="reviveLine"&&now>=S.transitionAt) {
    S.phase="restoring";S.hp=0;S.restoreAt=now;
  } else if(S.phase==="restoring"&&now-S.restoreAt>=45) {
    S.hp=Math.min(S.maxHp,S.hp+10000);S.restoreAt=now;
    if(S.hp>=S.maxHp){S.phase="fall";S.dialogue="";S.transitionAt=now+1800;S.crackAt=now;S.boss.y=20;}
  } else if(S.phase==="fall") {
    S.boss.y=Math.min(140,S.boss.y+dt*550);
    if(now>=S.transitionAt){S.phase="lastWords";say("Король зверей: Последние слова?",now);S.transitionAt=now+1000;}
  } else if(S.phase==="lastWords"&&now>=S.transitionAt) {
    S.phase="transform";S.transitionAt=now+1800;S.dragon=true;
  } else if(S.phase==="transform"&&now>=S.transitionAt) {
    S.phase="combat";S.boss.scale=1.6;S.boss.x=Math.random()<.5?95:305;S.boss.y=125;S.nextAttackAt=now+900;S.nextShotAt=now+240;S.phraseUntil=now+1000;setSkillControlsLocked(false);
  }
  if(!frozen&&S.boss.moveUntil&&now<S.boss.moveUntil&&S.phase==="combat"&&!S.attack){S.boss.x+=(S.boss.moveTarget-S.boss.x)*dt*2;}
  drawArenaBackground(now,dt);
  if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine") {
    ctx.fillStyle="#333";ctx.fillRect(40,40,320,12);ctx.fillStyle="#e33";ctx.fillRect(40,40,320*S.fakeHp,12);
  } else if(S.phase==="transform") {
    var transformElapsed=1800-(S.transitionAt-now);
    image("base",S.boss.x-44,S.boss.y-44,88,88,1-clamp(transformElapsed/500,0,1));
    image("dragon",S.boss.x-88,S.boss.y-88,176,176,clamp((transformElapsed-1300)/500,0,1));
    image("transform",S.boss.x-88,S.boss.y-88,176,176,1);
  } else {
    var bossKey=S.dragon?"dragon":"base",size=S.dragon?176:88;
    var drawBossX=S.boss.x+(now<(S.boss.shakeUntil||0)?(Math.random()-.5)*8:0)+(S.shake>0?(Math.random()-.5)*S.shake:0);S.shake=Math.max(0,S.shake-dt*30);
    if(!image(bossKey,drawBossX-size/2,S.boss.y-size/2,size,size,S.boss.alpha,S.boss.angle)){ctx.fillStyle="#a66c35";ctx.beginPath();ctx.arc(drawBossX,S.boss.y,size/2,0,Math.PI*2);ctx.fill();}
    if(S.crackAt&&now-S.crackAt<2000)image("crack",S.boss.x-28,S.boss.y+35,56,56,now-S.crackAt<1000?1:clamp(2-(now-S.crackAt)/1000,0,1));
  }
  drawAttackEffects(now);
  if(typeof renderSuperVisuals==="function"){ctx.save();try{renderSuperVisuals(ctx);}catch(e){console.error("[KAIDO] SUPER visuals",e);}finally{ctx.restore();}}
  if(typeof updateTakabaConfidenceDisplay==="function")updateTakabaConfidenceDisplay();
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
  drawOwnEffects(dt);drawPlayerBar();
  setSkillControlsLocked(locked());updateHud();
  if(active())frameId=requestAnimationFrame(render);
}
function click(ev) {
  if(!active())return;
  if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine"||S.phase==="fall"||S.phase==="lastWords") {
    if(S.phase==="fakehp"){S.fakeHp=0;return;}
    if(S.phase==="kingLine"){S.transitionAt=S.now;return;}
    if(S.phase==="reviveLine"){S.transitionAt=S.now;return;}
  }
}
function point(t){var r=canvas.getBoundingClientRect();return {x:(t.clientX-r.left)*400/Math.max(1,r.width),y:(t.clientY-r.top)*500/Math.max(1,r.height)};}
function touchStart(e){
  if(!active())return;
  if(locked()){if(e.cancelable)e.preventDefault();return;}
  if(window._joystick&&window._joystick.enabled)return;
  if(touchId===null&&e.changedTouches.length){var t=e.changedTouches[0];touchId=t.identifier;touchPoint=point(t);if(e.cancelable)e.preventDefault();}
}
function touchMove(e){
  if(touchId===null)return;
  for(var i=0;i<e.touches.length;i++){if(e.touches[i].identifier===touchId){touchPoint=point(e.touches[i]);if(e.cancelable)e.preventDefault();break;}}
}
function touchEnd(e){
  if(!active())return;
  if(locked()&&e.type!=="touchcancel")click(e);
  for(var i=0;i<e.changedTouches.length;i++){if(e.changedTouches[i].identifier===touchId){touchId=null;touchPoint=null;break;}}
}
function bindInput(){
  canvas.addEventListener("click",click);canvas.addEventListener("touchstart",touchStart,{passive:false});
  canvas.addEventListener("touchmove",touchMove,{passive:false});canvas.addEventListener("touchend",touchEnd);
  canvas.addEventListener("touchcancel",touchEnd);
}
function unbindInput(){
  touchId=null;touchPoint=null;if(!canvas)return;
  canvas.removeEventListener("click",click);canvas.removeEventListener("touchstart",touchStart);
  canvas.removeEventListener("touchmove",touchMove);canvas.removeEventListener("touchend",touchEnd);
  canvas.removeEventListener("touchcancel",touchEnd);
}
function install() {
  loadMedia();originalWin=window.winArena;
  window.winArena=function(){if(phaseOne()){beginPhase2();return;}if(active()){if(S.phase==="won")finishBoss();return;}if(originalWin)return originalWin.apply(this,arguments);};
  var oldStart=window.startArena,oldStop=window.stopArena,oldToggle=window.toggleSuper;
  if(oldStop)window.stopArena=function(){
    // resetAllSupers должен видеть контекст текущего босса при очистке.
    if(active()&&typeof resetAllSupers==="function")resetAllSupers();
    stopFight();return oldStop.apply(this,arguments);
  };
  if(oldStart)window.startArena=function(w){if(active())window.stopArena();var r=oldStart.apply(this,arguments);if(phaseOne()){setSkillControlsLocked(true);var n=document.getElementById("arenaBossName");if(n)n.innerText="МОЛОДОЙ КАЙДО · Избегайте зубов дракона";}return r;};
  if(oldToggle)window.toggleSuper=function(){if(phaseOne()||locked())return;return oldToggle.apply(this,arguments);};
  document.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target.closest("[data-mb-skill-slot],.btn-super,#whitebeardSkillBtn,#antiSpiralVoidSkillBtn,#gurrenToggleBtn,#gurrenBackBtn,#gurrenDrillBtn"):null;if(!t)return;if(phaseOne()||locked()){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}},true);
  window.addEventListener("keydown",function(e){if(locked()){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}},true);
  console.info("[KAIDO] Independent arena loaded");
}
window.MBKaidoIsActive=active;
window.MBKaidoBeginPhase2=beginPhase2;
window.MBKaidoGetContext=context;
window.MBKaidoGetState=function(){return active()?S.phase:"idle";};
window.MBKaidoCanControl=function(){return combat()&&!locked();};
window.MBKaidoClearAttacks=function(){if(active()){S.attacks.length=0;S.attack=null;S.nextAttackAt=S.now+300;if(["bite","grabSpin","grabBreath"].indexOf(S.phase)>=0){S.phase="combat";S.stunUntil=0;clampPlayer();}}};
window.MBKaidoDamagePlayer=damagePlayer;
window.MBKaidoTestRevive=function(v){if(active()&&window.__mbBossTestMode)player().hp=clamp(Number(v)||1,1,player().maxHp);};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);else install();

})();
/* Молодой Кайдо: фаза 2 — самостоятельная арена. Фаза 1 остаётся классической. */
(function () {
"use strict";
var S = null, images = {}, sounds = {}, originalWin = null, frameId = null, frameUsesHybridFPS = false;
var touchId = null, touchPoint = null, touchStartPoint = null, touchStartedAt = 0, touchDragged = false, secondaryTouchId = null, secondaryTouchStartPoint = null, secondaryTouchStartedAt = 0, secondaryTouchDragged = false, controlsLocked = null;
var canvas = null, ctx = null, gifNodes = {}, gifLayer = null, fireGifNodes = [];
var thirdPhasePromptLayer=null,thirdPhasePromptTitle=null,thirdPhasePromptHint=null,thirdPhasePromptCount=null;
var ASSET = "kaido/";
var ATTACK_PAUSE=1500, VORTEX_PAUSE=500, GRAB_DELAY=300, GRAB_DASH_MS=350, GRAB_SPEED=1000;
var KAIDO_BASE_PLAYER_SPEED=2.4, BEAST_WILL_COOLDOWN=7000, BEAST_WILL_TRIGGER_Y=500*(1-.20), BEAST_WILL_BASE_CHANCE=.25, BEAST_WILL_BASE_CHANCE_BEFORE_ARTIFACT=.10;
var VORTEX_ROTATION_OFFSET=-Math.PI/2;
var VORTEX_SLASH_CENTER_X=200,VORTEX_SLASH_CENTER_Y=125,VORTEX_SLASH_TRAVEL=115;
var KAIDO_ORBIT_CENTER_X=200,KAIDO_ORBIT_CENTER_Y=125,KAIDO_ORBIT_RADIUS=58,KAIDO_ORBIT_START_ANGLE=-Math.PI/2;
var VORTEX_SPEED=78, VORTEX_RENDER_SIZE=72, VORTEX_HIT_RADIUS=33, VORTEX_PULL_RADIUS=150;
var VORTEX_TURN_RATE=1.05, VORTEX_PLAYER_PULL_FORCE=9.1, VORTEX_MAX_PULLED_SLASHES=5;
var RUMBLE_MAX_RADIUS=100, RUMBLE_HIT_RADIUS=25;
var THIRD_PHASE_BOSS_SIZE=140/1.5, THIRD_PHASE_BOSS_RADIUS=THIRD_PHASE_BOSS_SIZE/2;
var imageNames = {
  base:"Кайдо база.PNG", dragon:"Дракон .PNG", dragonHurt:"Дракон урон.PNG", crack:"Треск.PNG", vortex:"Вихрь.PNG",
  slash:"Слеш .PNG", whirl:"Вертушка.PNG", section:"Слеш 2.PNG", transform:"Пердеж.GIF", breath:"Бум.GIF", furiousFlame:"Яростное пламя.GIF", bite:"Укус.GIF",
  artifact:"Артефакт.PNG", club:"Булава.PNG", playerSlash:"Атака игрока.PNG", sword1:"Меч 1.PNG", sword2:"Меч 2.PNG", oden:"оден.png", parryFlash:"Парирование.PNG", will:"Воля.PNG", nitoryu:"Ниторию.PNG", hybrid:"Гибрид.PNG", hybridHurt:"Гибрид урон.PNG"
};
var imagePaths = {oden:"Model/оден.png"};
var soundNames = { danger:"Опасность.mp3", boom:"Бум 1.mp3", slash:"Слеш 1.mp3", beastLightning:"Слеш.mp3", rumble:"Рев.mp3", rumble2:"Рев 2.mp3", phaseStart:"Начинается в начале второй фазы.mp3", phaseOst:"Kaido dragon ost.mp3", impact:"Удар.mp3", loot:"Лут.mp3", parry1:"Пери 1.mp3", parry3:"Пери 3.mp3", parry2:"Пари 2.mp3", transitionFlame:"Пламя переход.mp3", critical:"Крит .mp3" };
function ensureGifNodes(){
  if(!canvas||!canvas.parentElement)return;
  if(!gifLayer){
    gifLayer=document.createElement("div");
    gifLayer.style.cssText="position:absolute;pointer-events:none;overflow:hidden;z-index:5;";
  }
  if(gifLayer.parentElement!==canvas.parentElement)canvas.parentElement.appendChild(gifLayer);
  ensureThirdPhasePromptLayer();
  ["transform","breath","furiousFlame","bite"].forEach(function(k){
    if(gifNodes[k])return;
    var im=document.createElement("img");im.alt="";im.draggable=false;
    im.style.cssText="position:absolute;display:none;pointer-events:none;object-fit:contain;max-width:none;max-height:none;border:0;";
    if(k==="bite"){im.style.objectFit="fill";im.style.background="#000";im.style.zIndex="3";}
    if(k==="breath")im.style.objectFit="fill";
    im.src=ASSET+imageNames[k];gifLayer.appendChild(im);gifNodes[k]=im;
  });
}
function ensureThirdPhasePromptLayer(){
  if(!canvas||!canvas.parentElement)return;
  if(!thirdPhasePromptLayer){
    thirdPhasePromptLayer=document.createElement("div");
    thirdPhasePromptLayer.style.cssText="position:absolute;pointer-events:none;overflow:hidden;z-index:60;display:none;";
    function makePrompt(color,size){
      var el=document.createElement("div");el.style.cssText="position:absolute;white-space:nowrap;pointer-events:none;text-align:center;font-family:Arial,sans-serif;font-weight:900;color:"+color+";font-size:"+size+"px;text-shadow:0 2px 3px #000,0 0 5px #000;line-height:1.15;";
      el.style.opacity="0.5";thirdPhasePromptLayer.appendChild(el);return el;
    }
    thirdPhasePromptTitle=makePrompt("#fff",34);thirdPhasePromptHint=makePrompt("rgba(255,255,255,.62)",13);thirdPhasePromptCount=makePrompt("#fff",18);
  }
  if(thirdPhasePromptLayer.parentElement!==canvas.parentElement)canvas.parentElement.appendChild(thirdPhasePromptLayer);
}
function syncThirdPhasePromptLayer(){
  if(!canvas||!thirdPhasePromptLayer||!canvas.parentElement)return null;
  var cr=canvas.getBoundingClientRect(),pr=canvas.parentElement.getBoundingClientRect();
  if(!cr.width||!cr.height)return null;
  var sx=cr.width/Math.max(1,canvas.offsetWidth||cr.width),sy=cr.height/Math.max(1,canvas.offsetHeight||cr.height);
  var bw=(canvas.clientLeft||0)*sx,bh=(canvas.clientTop||0)*sy,w=Math.max(1,cr.width-2*bw),h=Math.max(1,cr.height-2*bh);
  thirdPhasePromptLayer.style.left=(cr.left-pr.left+bw)+"px";thirdPhasePromptLayer.style.top=(cr.top-pr.top+bh)+"px";
  thirdPhasePromptLayer.style.width=w+"px";thirdPhasePromptLayer.style.height=h+"px";
  return {sx:w/400,sy:h/500};
}
function drawThirdPhasePrompts(now){
  if(!thirdPhasePromptLayer)return;
  if(!S||S.thirdPhaseStage!=="struggle"){thirdPhasePromptLayer.style.display="none";return;}
  var scale=syncThirdPhasePromptLayer();if(!scale)return;thirdPhasePromptLayer.style.display="block";
  var sx=scale.sx,sy=scale.sy,clickAge=now-(S.thirdPhaseLastClickAt||0);
  var wobble=Math.sin(now*.045)*3+(clickAge<220?Math.sin(clickAge*.12)*7:0);
  function place(el,x,y,size,offsetX){
    el.style.left=(x*sx)+"px";el.style.top=(y*sy)+"px";el.style.fontSize=(size*sy)+"px";
    el.style.transform="translate(-50%,-50%) translateX("+(offsetX*sx)+"px)";
  }
  thirdPhasePromptTitle.textContent="БОРИСЬ";place(thirdPhasePromptTitle,200,190+Math.sin(now*.04)*3,34,wobble);
  thirdPhasePromptHint.textContent=now<S.thirdPhaseTextUntil?"нажми на экран 50 раз":"";place(thirdPhasePromptHint,200,218,13,0);
  var milestone=Math.floor(S.thirdPhaseClicks/10)*10;
  thirdPhasePromptCount.textContent=milestone>0&&now<S.thirdPhaseCounterUntil?String(milestone)+"/50":"";place(thirdPhasePromptCount,38,260,18,Math.sin(now*.09)*3);
}
function syncGifLayer(){
  if(!canvas||!gifLayer||!canvas.parentElement)return null;
  var cr=canvas.getBoundingClientRect(),pr=canvas.parentElement.getBoundingClientRect();
  if(!cr.width||!cr.height)return null;
  // Привязка именно к игровому полю, без рамки canvas; эффект обрезается по краям.
  var sx=cr.width/Math.max(1,canvas.offsetWidth||cr.width),sy=cr.height/Math.max(1,canvas.offsetHeight||cr.height);
  var bw=(canvas.clientLeft||0)*sx,bh=(canvas.clientTop||0)*sy;
  var w=Math.max(1,cr.width-2*bw),h=Math.max(1,cr.height-2*bh);
  gifLayer.style.left=(cr.left-pr.left+bw)+"px";gifLayer.style.top=(cr.top-pr.top+bh)+"px";
  gifLayer.style.width=w+"px";gifLayer.style.height=h+"px";
  return {sx:w/400,sy:h/500};
}
function showGif(k,x,y,w,h,opacity,rotation,transformOrigin){
  var im=gifNodes[k],scale=syncGifLayer();if(!im||!scale)return;
  var sx=scale.sx,sy=scale.sy;
  im.style.display="block";im.style.left=(x*sx)+"px";im.style.top=(y*sy)+"px";
  im.style.width=(w*sx)+"px";im.style.height=(h*sy)+"px";im.style.opacity=String(opacity===undefined?1:opacity);
  if(rotation!==undefined){
    var c=Math.cos(rotation),s=Math.sin(rotation);
    im.style.transformOrigin=transformOrigin||"50% 0";
    // Поворот в координатах арены, включая разные масштабы X и Y.
    im.style.transform="matrix("+[c,s*sy/sx,-s*sx/sy,c,0,0].join(",")+")";
  }else im.style.transform="none";
  if(k==="bite")gifLayer.style.zIndex="30";
}
function showGifContained(k,x,y,maxW,maxH,opacity){
  var im=gifNodes[k];if(!im||!im.naturalWidth||!im.naturalHeight){hideGif(k);return;}
  var scale=Math.min(maxW/im.naturalWidth,maxH/im.naturalHeight);
  var w=im.naturalWidth*scale,h=im.naturalHeight*scale;
  showGif(k,x+(maxW-w)/2,y+(maxH-h)/2,w,h,opacity);
}
function hideGif(k){if(gifNodes[k])gifNodes[k].style.display="none";if(k==="bite"&&gifLayer)gifLayer.style.zIndex="5";}
function restartGif(k){var im=gifNodes[k];if(!im)return;im.style.display="none";im.removeAttribute("src");im.src=ASSET+imageNames[k];}
function hideGifs(){Object.keys(gifNodes).forEach(hideGif);}
function loadMedia() {
  Object.keys(imageNames).forEach(function(k) {
    var im = new Image(); im.decoding = "async"; im.src = imagePaths[k] || ASSET + imageNames[k]; images[k] = im;
    im.onerror = function(){ console.warn("[KAIDO] Не удалось загрузить изображение:", im.src); };
  });
  Object.keys(soundNames).forEach(function(k) {
    var au = new Audio(); au.preload = "auto"; if(k==="phaseOst")au.loop=true; au.src = ASSET + soundNames[k]; sounds[k] = au;
    au.onerror = function(){ console.warn("[KAIDO] Не удалось загрузить звук:", au.src); if(k==="rumble2"&&sounds.rumble)sounds.rumble2=sounds.rumble; };
  });
}
function play(k, restart) {
  var a = sounds[k]; if (!a) return;
  try { if (restart !== false) a.currentTime = 0; a.volume = (typeof soundMaster === "number" ? Math.max(0, Math.min(1, soundMaster)) : 1); var p=a.play(); if(p&&p.catch)p.catch(function(){}); } catch(e) {}
}
function stop(k) { var a=sounds[k]; if(a){try{a.pause();a.currentTime=0;}catch(e){}} }
function updatePhaseMusic(timestamp){
  if(!S)return;
  var base=typeof soundMaster==="number"?Math.max(0,Math.min(1,soundMaster)):1;
  if(S.artifactMusicFadeOutAt&&sounds.phaseOst){
    var fadeOut=clamp((timestamp-S.artifactMusicFadeOutAt)/1200,0,1);sounds.phaseOst.volume=base*(1-fadeOut);
    if(fadeOut>=1){try{sounds.phaseOst.pause();}catch(e){}S.artifactMusicFadeOutAt=0;S.artifactMusicPaused=true;}return;
  }
  if(S.artifactMusicPaused&&S.artifactMusicResumeAt&&timestamp>=S.artifactMusicResumeAt){
    try{sounds.phaseOst.loop=true;sounds.phaseOst.volume=0;var resumePromise=sounds.phaseOst.play();if(resumePromise&&resumePromise.catch)resumePromise.catch(function(){});}catch(e){}
    S.artifactMusicPaused=false;S.artifactMusicResumeAt=0;S.artifactMusicFadeInAt=timestamp;
  }
  if(S.artifactMusicFadeInAt&&sounds.phaseOst){
    var fadeIn=clamp((timestamp-S.artifactMusicFadeInAt)/1500,0,1);sounds.phaseOst.volume=base*fadeIn;
    if(fadeIn>=1)S.artifactMusicFadeInAt=0;return;
  }
  if(!S.phaseMusicStartedAt)return;
  if(!S.phaseMusicOstStarted&&timestamp-S.phaseMusicStartedAt>=5000){
    stop("phaseStart");var ost=sounds.phaseOst;
    if(ost){try{ost.currentTime=0;ost.volume=0;ost.loop=true;var promise=ost.play();if(promise&&promise.catch)promise.catch(function(){});}catch(e){}}
    S.phaseMusicOstStarted=true;S.phaseMusicFadeAt=timestamp;
  }
  if(S.phaseMusicOstStarted&&sounds.phaseOst){sounds.phaseOst.volume=base*clamp((timestamp-S.phaseMusicFadeAt)/1500,0,1);}
}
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
    hp:0,maxHp:0, fakeHp:1, vortexReadyAt:0, vortexSlowMultiplier:1, furiousFlameSlowUntil:0, thirdPhaseVisualHpOverride:null, clubAngleOffset:0, playerMoveX:0, playerMoveY:0, knockbackVX:0, knockbackVY:0, knockbackUntil:0, dialogue:"", dialogueAt:0, dialogueIndex:0, transitionAt:0, fallStartAt:0, fallImpactPlayed:false, autoAttackUnlocked:false, vortexHazards:[],
    attack:null, attacks:[], nextAttackAt:0, cooldowns:{}, roarBoostUntil:0, antiHealUntil:0, stunUntil:0,
    phaseMusicStartedAt:0, phaseMusicOstStarted:false, phaseMusicFadeAt:0,
    beastFires:[], bottomPresenceMs:0, beastWillChanceBoostUntil:0, beastWillChanceBoostMultiplier:1,
    motionVX:0,motionVY:0,motionSampleX:200,motionSampleY:410,
    dodge:null, dodgeCooldownUntil:0, dodgeTrails:[], hybridDodge:null, hybridDodgeCharges:2, hybridDodgeRechargeAt:[], hybridDodgeCooldownUntil:0, hybridDodgeInvulnerableUntil:0, hybridDodgeTrail:[],
    playerHpLast:0, slashAudioAt:0, dragon:false, invulnerable:false, biteAt:0, breathAt:0,
    lastDamageAt:0, attackCount:0, forceBeastWill:false, firstAttackTimerStarted:false, firstAttackTimerAt:0, firstAttackAt:0, artifactTriggered:false, artifactStage:null, artifactStageAt:0, artifactSpawnAt:0, artifactReadyAt:0, artifactAutoEquipAt:0, artifactEquipped:false, artifactSlashes:[], artifactNextSlashAt:0, artifactSlashIndex:0, artifactOdenUntil:0, artifactBurstAt:0, artifactMusicFadeOutAt:0, artifactMusicPaused:false, artifactMusicResumeAt:0, artifactMusicFadeInAt:0, kenDashes:0,kenRechargeAt:[],kenDashReadyAt:0,kenDash:null,kenTrail:[],lastKenTapAt:0,lastKenTapPoint:null,suppressKenClickUntil:0,parryCharges:0,parryMaxCharges:3,parryRechargeAt:[],parryReadyAt:0,superParryChargeMs:0,superParryUntil:0,superParrySlashBoostUntil:0,parryActive:false,parryActiveUntil:0,parryAnimUntil:0,parryFlashX:200,parryFlashY:410,swordSwing:null,lastAttackType:null, successfulGrab:false, deathDone:false, clickCount:0, movePhase:0, thirdPhaseStage:null, thirdPhaseAt:0, thirdPhaseClicks:0, thirdPhaseClickDeadline:0, thirdPhaseTextUntil:0, thirdPhaseLastClickAt:0, thirdPhaseCounterUntil:0, thirdPhaseSparks:[], thirdPhaseCrossAt:0, thirdPhaseImpactAt:0, thirdPhaseReturnAt:0, thirdPhaseDialogueAt:0, thirdPhaseNextAt:0, thirdPhaseRetryAt:0, thirdPhaseDashFromX:200, thirdPhaseDashFromY:410, thirdPhaseBossStartX:200, thirdPhaseBossStartY:115, thirdPhaseDialogueIndex:0, thirdPhaseComplete:false, thirdPhaseHurtUntil:0, testSlashBoostUntil:0, testSlashBoostReadyAt:0
  };
}
function active(){return !!(S&&S.active);}
function combat(){return active()&&S.phase==="combat";}
function locked(){return active()&&(!combat()||S.now<S.stunUntil||(S.artifactStage&&S.artifactStage!=="ready"));}
function phaseOne(){return typeof arenaActive!=="undefined"&&arenaActive&&arenaCurrentWave===750&&!window.__mbGERTrainingMode&&!window.__mbJoystickTrainingMode;}
function isModeratorMode(){try{return typeof window.MBHasModeratorAccess==="function"?window.MBHasModeratorAccess()===true:(typeof moderUnlocked!=="undefined"&&moderUnlocked===true);}catch(e){return false;}}
function player(){return S.player;}
function bossRadius(){return S.thirdPhaseHybrid?THIRD_PHASE_BOSS_RADIUS:(S.dragon?66:35);}
function clampPlayer(){
  var p=player(), r=Math.max(4,p.size);
  var tuskEscapePosition = typeof window.MBJohnnyTuskEscapeClampPositionForContext === "function"
    ? window.MBJohnnyTuskEscapeClampPositionForContext("kaido", p.x, p.y, r,
        {left:r,right:400-r,top:32+r,bottom:478-r}) : null;
  if (tuskEscapePosition) {
    p.x=tuskEscapePosition.x;p.y=tuskEscapePosition.y;
    return;
  }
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
  if(name) name.innerText="МОЛОДОЙ КАЙДО · "+(S.thirdPhaseHybrid?"ГИБРИДНАЯ ФОРМА":(S.dragon?"ДРАКОНЬЯ ФОРМА":"ВТОРАЯ ФАЗА"));
  var timer=document.getElementById("arenaTimer"); if(timer) timer.innerText="∞";
  var hp=document.getElementById("arenaHP"); if(hp) hp.innerText=Math.max(0,Math.ceil(player().hp));
  var speed=document.getElementById("arenaSpeedDisplay");if(speed)speed.innerText=player().speed.toFixed(2);
  var boost=document.getElementById("kaidoSlashBoostBtn");if(boost){var available=active()&&S.artifactEquipped&&S.phase==="combat"&&!S.thirdPhaseStage;boost.style.display=available?"inline-flex":"none";var remaining=Math.max(0,(S.testSlashBoostReadyAt||0)-S.now);boost.disabled=remaining>0;boost.style.opacity=remaining>0?".55":"1";boost.textContent=remaining>0?"УронТест · "+(remaining/1000).toFixed(1)+"с":"УронТест";}
}
function setSkillControlsLocked(locked){if(controlsLocked===locked)return;controlsLocked=locked;["superBtn","superBtn2","superBtnDeactivate","whitebeardSkillBtn","antiSpiralVoidSkillBtn","gurrenToggleBtn","gurrenBackBtn","gurrenDrillBtn"].forEach(function(id){var el=document.getElementById(id);if(!el)return;el.style.opacity=locked?".35":"";el.style.pointerEvents=locked?"none":"";});}
function beginPhase2(skipFirstPhaseIntro) {
  if(active()||!phaseOne())return;
  canvas=document.getElementById("arenaCanvas");if(!canvas)return;
  ctx=canvas.getContext("2d");if(!ctx)return;ensureGifNodes();
  var inheritedHp=Math.max(1,Number(arenaHP)||1), inheritedMax=Math.max(1,Number(arenaMaxHP)||1);
  var inheritedSize=heart.size, inheritedHitbox=heart.hitbox;
  var bossMax=Math.max(1000,Number(arenaBossOriginalMaxHP)||133035);
  var menuMusicWasPlaying=false;
  try { menuMusicWasPlaying=typeof currentMusic!=="undefined"&&!!currentMusic&&!currentMusic.paused; } catch(e) {}
  // Снимаем обычный цикл, но не закрываем overlay и не завершаем бой.
  if(!window.MBReleaseArenaForKaido||!window.MBReleaseArenaForKaido())return;
  S=makeState();S.active=true;S.phase=skipFirstPhaseIntro?"fall":"fakehp";S.started=performance.now();S.last=S.started;S.now=S.started;
  S.maxHp=bossMax;S.hp=0;S.fakeHp=skipFirstPhaseIntro?0:bossMax;S.fakeHpDropAt=S.started;S.fakeHpDropDuration=180;S.menuMusicWasPlaying=menuMusicWasPlaying;S.lastPlayerHitAt=S.started;
  if(skipFirstPhaseIntro){S.fallStartAt=S.started+1000;S.fallImpactPlayed=false;S.transitionAt=S.started+1500;S.crackAt=0;S.phaseMusicStartedAt=performance.now();}
  window.__mbExclusiveBossMusicOwner="kaido";
  if(typeof window.stopAllMusic==="function"){try{window.stopAllMusic();}catch(e){}}
  S.player.hp=Math.min(inheritedHp,inheritedMax);S.player.maxHp=inheritedMax;
  S.player.size=inheritedSize;S.player.hitbox=inheritedHitbox;S.player.speed=KAIDO_BASE_PLAYER_SPEED;
  S.boss.x=200;S.boss.y=skipFirstPhaseIntro?20:115;
  if(skipFirstPhaseIntro)play("phaseStart",true);
  bindInput();setSkillControlsLocked(true);
  if(typeof initSuperState==="function")initSuperState();
  updateHud();
  frameUsesHybridFPS=typeof window.MBStartHybridLoop==="function";
  frameId=frameUsesHybridFPS?window.MBStartHybridLoop(render):requestAnimationFrame(render);
  console.info("[KAIDO] Самостоятельная фаза 2 началась");
}
function stopFight() {
  if(thirdPhasePromptLayer&&thirdPhasePromptLayer.parentNode)thirdPhasePromptLayer.parentNode.removeChild(thirdPhasePromptLayer);
  thirdPhasePromptLayer=null;thirdPhasePromptTitle=null;thirdPhasePromptHint=null;thirdPhasePromptCount=null;
  if(sounds.transitionFlame)sounds.transitionFlame.loop=false;
  if(frameId!==null){
    if(frameUsesHybridFPS&&typeof window.MBStopHybridLoop==="function")window.MBStopHybridLoop(frameId);
    else cancelAnimationFrame(frameId);
    frameId=null;
  }
  frameUsesHybridFPS=false;
  unbindInput();hideGifs();fireGifNodes.forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);});fireGifNodes=[];Object.keys(sounds).forEach(stop);
  if(S)S.active=false;
  S=null;setSkillControlsLocked(false);
  if(window.__mbExclusiveBossMusicOwner==="kaido")window.__mbExclusiveBossMusicOwner=null;
  if(window._uniqueSuperBossId==="kaido")window._uniqueSuperBossId=null;
}
function setPhaseHp(v,source,exactDamage) {
  if(!combat())return 0;
  if(S.invulnerable||S.dodge)return 0;
  if(S.thirdPhaseStage)return 0;
  var old=S.hp, exactJohnnyTusk=source==="johnnyTuskExact";
  var requested=exactJohnnyTusk?old:Math.max(0,Number(v)||0);
  if(!exactJohnnyTusk&&requested>=old)return 0;
  var raw=exactJohnnyTusk?Math.max(0,Number(exactDamage)||0):old-requested;
  if(!exactJohnnyTusk&&typeof window.MBJohnnyTuskBoostMarkedDamage==="function")raw=window.MBJohnnyTuskBoostMarkedDamage("kaido","kaido",raw);
  if(!exactJohnnyTusk&&S.attack){
    var reducedDuringAttack=S.attack.type==="rumble"||S.attack.type==="vortex"||S.attack.type==="vortexSlash"||
      (S.attack.type==="bite"||S.attack.type==="grabSpin"||S.attack.type==="grabBreath");
    if(reducedDuringAttack)raw*=.90;
  }
  var allowed=isModeratorMode()
    ? Math.min(Math.max(1,Math.floor(S.maxHp*.25)),Math.max(1,Math.floor(old)))
    : (exactJohnnyTusk
      ? Math.min(Math.max(1,Math.floor(raw)),Math.max(1,Math.floor((old-1)*.25)),Math.max(1,Math.floor(S.maxHp*.13)))
      : Math.min(Math.max(1,Math.floor(raw*.30)),Math.max(1,Math.floor((old-1)*.25)),Math.max(1,Math.floor(S.maxHp*.13))));
  var hpFloor=S.thirdPhaseComplete?0:S.maxHp*.10;
  S.hp=Math.max(hpFloor,old-allowed);
  if(!S.thirdPhaseComplete&&S.hp<=hpFloor+0.001&&!S.thirdPhaseStage){S.hp=hpFloor;beginThirdPhaseSequence(S.now);}
  S.lastDamageAt=S.now;
  S.shake=Math.max(S.shake||0,5);
  var dealt=old-S.hp;
  if(S.hp<=1){S.hp=0;S.phase="won";} // Завершение в цикле, не внутри callback SUPER.
  return dealt;
}
window.MBKaidoApplyJohnnyTuskDamage = function(amount) {
  var exactAmount=Math.max(1,Math.floor(Number(amount)||1));
  if(!combat())return 0;
  return setPhaseHp(S.hp,"johnnyTuskExact",exactAmount);
};
function finishBoss() {
  if(!active()||S.deathDone)return;
  S.deathDone=true;
  if(!window.__mbBossTestMode && typeof window.MBJeppeQuestOnYoungKaidoVictory==="function"){
    try{window.MBJeppeQuestOnYoungKaidoVictory();}catch(e){console.error("[KAIDO] Не удалось обработать награду квеста Джеппели",e);}
  }
  if(typeof sfxArenaVictory==="function")sfxArenaVictory();
  if(typeof originalWin==="function")originalWin();
  else stopFight();
}
function finishLoss(){
  if(!active()||S.deathDone)return;
  S.deathDone=true;
  if(typeof resetAllCooldowns==="function")resetAllCooldowns();
  if(typeof sfxArenaDeath==="function")sfxArenaDeath();
  if(window.__mbBossTestMode&&typeof window.MBBossTestFinish==="function"){
    if(typeof stopArena==="function")stopArena();else stopFight();
    window.MBBossTestFinish("loss",true);return;
  }
  if(typeof playerHp!=="undefined")playerHp=0;
  var cleanupKaido=function(){if(typeof stopArena==="function")stopArena();else stopFight();};
  var deferred=typeof window.MBMarkBossDeathForCinematic==="function"&&window.MBMarkBossDeathForCinematic(cleanupKaido);
  if(!deferred)cleanupKaido();
  if(typeof defeat==="function")defeat();
}
function setPlayerHp(v){
  if(!active())return;
  var p=player();v=clamp(Number(v)||0,0,p.maxHp);
  if(v>p.hp&&S.now<S.antiHealUntil)return;
  if(v<p.hp){S.lastPlayerHitAt=S.now;if(!(S.superParryUntil>S.now))S.superParryChargeMs=0;}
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
    getCompanionThreats:function(){
      var out=[],currentAttack=state.attack;
      function addThreat(source,fields){
        if(!source)return;
        var descriptor=source._mbGERCompanionThreat;
        if(!descriptor){
          descriptor={_mbGESourceAction:source};
          source._mbGERCompanionThreat=descriptor;
        }
        Object.keys(descriptor).forEach(function(key){
          if(key!=="_mbGESourceAction")delete descriptor[key];
        });
        Object.assign(descriptor,fields);
        descriptor._mbGESourceAction=source;
        out.push(descriptor);
      }
      if(currentAttack){
        if(currentAttack.type==="breath"){
          var line=breathLine(currentAttack);
          addThreat(currentAttack,{
            type:"beam",x1:line.x,y1:line.y,x2:line.ex,y2:line.ey,
            width:44,state:"active",damage:Math.max(1,p.maxHp*.10)
          });
        }else if(currentAttack.type==="grabWarning"||currentAttack.type==="grabDelay"||
                 currentAttack.type==="grabDash"){
          var isDashing=currentAttack.type==="grabDash";
          addThreat(currentAttack,{
            type:"boss_dash",
            x:isDashing?state.boss.x:Number(currentAttack.ox),
            y:isDashing?state.boss.y:Number(currentAttack.oy),
            targetX:Number(currentAttack.ex),targetY:Number(currentAttack.ey),
            size:bossRadius()*2,
            state:isDashing?"active":"warning",
            warningTimer:isDashing?0:Math.max(1,Number(currentAttack.end)-Number(state.now)),
            damage:Math.max(1,p.maxHp*.2)
          });
        }else if(currentAttack.type==="grabBreath"){
          addThreat(currentAttack,{
            type:"zonelaser",zone:"lower",height:310,state:"active",
            damage:Math.max(1,p.maxHp*.2)
          });
        }else if(currentAttack.type==="vortex"){
          addThreat(currentAttack,{
            type:"well",x:Number(currentAttack.cx),y:Number(currentAttack.cy),
            radius:VORTEX_PULL_RADIUS+8,state:"warning",
            warningTimer:Math.max(1,Number(currentAttack.spinEnd)-Number(state.now)),
            damage:Math.max(1,p.maxHp*.03)
          });
        }
      }
      for(var i=0;i<state.vortexHazards.length;i++){
        var vortex=state.vortexHazards[i];
        if(!vortex||vortex.latched)continue;
        addThreat(vortex,{
          type:"well",x:Number(vortex.x),y:Number(vortex.y),
          vx:Number(vortex.vx)||0,vy:Number(vortex.vy)||0,
          _mbGEVelocityScale:1/60,
          speed:Math.hypot(Number(vortex.vx)||0,Number(vortex.vy)||0),
          homing:vortex.seeking===true,homingTarget:"player",
          targetX:p.x,targetY:p.y,
          radius:vortex.outerRadius||VORTEX_PULL_RADIUS+8,state:"active",
          damage:Math.max(1,p.maxHp*.03)
        });
      }
      return out;
    },
    getParticles:function(){return state.particles;},getShockwaves:function(){return state.rings;},
    getBossMaxHp:function(){return state.maxHp;},getBossHp:function(){return state.hp;},
    setBossMaxHp:function(v){return S===state?setPhaseHp(v,"cardSkill"):0;},
    damageBoss:function(amount){return S===state?setPhaseHp(state.hp-Math.max(0,Number(amount)||0),"cardSkill"):0;},
    getBossPosition:function(){return {x:state.boss.x,y:state.boss.y,id:"kaido",radius:state.thirdPhaseHybrid?THIRD_PHASE_BOSS_RADIUS:(state.dragon?88:44)};},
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
  S.attacks.push({x:x,y:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    size:size*2,hitRadius:size*.75,type:kind||"slash",kind:kind||"slash",
    _mbGEProjectile:true,_mbGEVelocityScale:1/60,life:0,hit:false});
}
function attackVortexSlash(now) {
  var b=S.boss,cx=VORTEX_SLASH_CENTER_X,cy=VORTEX_SLASH_CENTER_Y,approachMs=S.artifactEquipped?250:450,rotationMs=S.artifactEquipped?4500:5000;
  var startX=cx+Math.cos(KAIDO_ORBIT_START_ANGLE)*KAIDO_ORBIT_RADIUS;
  var startY=cy+Math.sin(KAIDO_ORBIT_START_ANGLE)*KAIDO_ORBIT_RADIUS;
  S.attack={type:"vortexSlash",start:now,approachEnd:now+approachMs,rotateStart:now+approachMs,end:now+approachMs+rotationMs,
    cx:cx,cy:cy,angle:KAIDO_ORBIT_START_ANGLE,vortexAngle:0,originX:b.x,originY:b.y,
    orbitStartX:startX,orbitStartY:startY,rowIndex:0,nextSlashAt:now+approachMs+(S.artifactEquipped?600:1000)};
  b.moveTarget=cx;b.moveUntil=0;if(!S.artifactEquipped)S.cooldowns.vortexSlash=now+10000;
  startSlashSound(now);
}
function attackRoar(now) {
  var duration=S.thirdPhaseHybrid?3000:(S.artifactEquipped?3000:5000);
  S.attack={type:"roar",start:now,end:now+duration,nextShot:now};
  S.cooldowns.roar=now+(S.thirdPhaseHybrid?5000:(S.artifactEquipped?5000:6000)); S.boss.shakeUntil=now+duration;
}
function attackBeastWill(now){
  var thirdPhase=!!S.thirdPhaseHybrid,marks=[],MARK_RADIUS=35,MARK_SPACING=50;
  function canPlace(x,y,minY,maxY,damage){
    x=clamp(x,MARK_RADIUS,400-MARK_RADIUS);y=clamp(y,minY,maxY);
    for(var i=0;i<marks.length;i++){var dx=x-marks[i].x,dy=y-marks[i].y;if(dx*dx+dy*dy<MARK_SPACING*MARK_SPACING)return null;}
    return {x:x,y:y,radius:MARK_RADIUS,damage:damage,struck:false,lightningAt:0};
  }
  function fillMarkRow(count,minY,maxY,damage){
    for(var mi=0;mi<count;mi++){var placed=null;
      for(var attempt=0;attempt<300&&!placed;attempt++)placed=canPlace(35+Math.random()*330,minY+Math.random()*(maxY-minY),minY,maxY,damage);
      if(!placed){for(var gy=minY;gy<=maxY&&!placed;gy+=Math.max(20,Math.floor((maxY-minY)/2))){var offset=(Math.round((gy-minY)/Math.max(1,(maxY-minY)/2))%2)*25;for(var gx=35+offset;gx<=365&&!placed;gx+=50)placed=canPlace(gx,gy,minY,maxY,damage);}}
      if(placed)marks.push(placed);
    }
  }
  fillMarkRow(5+Math.floor(Math.random()*6),425,465,thirdPhase?.05:.03);
  if(S.artifactEquipped)fillMarkRow(3+Math.floor(Math.random()*3),285,340,thirdPhase?.04:.02);
  S.attack={type:"beastWill",start:now,end:now+marks.length*250+500,marks:marks,
    warningUntil:now+250,nextStrikeAt:now+250,nextWaveAt:now,strikeCount:0,
    lightning:null,lightnings:[],lastLightningAt:0};
  S.cooldowns.beastWill=now+(S.artifactEquipped?(S.thirdPhaseHybrid?5000:4000):(BEAST_WILL_COOLDOWN+1000));
  S.boss.shakeUntil=S.attack.end;play(thirdPhase?(Math.random()<.5?"rumble":"rumble2"):"rumble",true);
}
function attackRumble(now){
  S.attack={type:"rumble",start:now,moveEnd:now+300,roarStart:now+300,end:now+3300,fromX:S.boss.x,fromY:S.boss.y,toX:200,toY:125,roarStarted:false,waveIndex:0,waves:[]};
  S.boss.shakeUntil=now+3300;
  S.cooldowns.rumble=now+20000;
}
function attackBreath(now, special) {
  var targetX=clamp(player().x,35,365);
  S.attack={type:"breath",start:now,end:now+(special?1100:1000),targetX:targetX,special:!!special,hit:false};
  // До артефакта Дыхание сокращает КД Воли зверя на 2 секунды и даёт старое усиление x5.
  // После артефакта сбрасывает КД полностью и гарантирует Волю зверя на 3 секунды.
  var beastWillReadyAt=Number(S.cooldowns.beastWill)||now;
  if(S.artifactEquipped){S.cooldowns.beastWill=now;S.beastWillChanceBoostMultiplier=4;}
  else{S.cooldowns.beastWill=Math.max(now,beastWillReadyAt-2000);S.beastWillChanceBoostMultiplier=5;}
  S.beastWillChanceBoostUntil=now+3000;
  S.boss.shakeUntil=now+1000; S.breathAt=now; play("boom",true);
}
function getThirdPhaseClubOrigin() {
  // Центр булавы вычисляется по той же трансформации, что и при отрисовке оружия.
  var angle=(S.boss.angle||0)+(S.clubAngleOffset||0),clubCenterOffset=-THIRD_PHASE_BOSS_SIZE*.65;
  return {x:S.boss.x+Math.cos(angle)*clubCenterOffset,y:S.boss.y+Math.sin(angle)*clubCenterOffset};
}
function attackThirdPhaseMaceWindup(type,now) {
  S.attack={type:type,start:now,releaseAt:now+500,returnAt:now+800,originX:S.boss.x,originY:S.boss.y,launched:false};
}
function attackThirdPhaseSection(now) {
  attackThirdPhaseMaceWindup("thirdSectionWindup",now);
}
function attackThirdPhaseFuriousFlame(now) {
  S.attack={type:"thirdFuriousFlameMove",start:now,end:now+375,fromX:S.boss.x,fromY:S.boss.y,targetX:200,targetY:250,launched:false};
}
function attackVortex(now) {
  var readyAt=Math.max(S.cooldowns.vortex||0,S.vortexReadyAt||0);
  if(now<readyAt)return false;
  S.vortexReadyAt=now+5000;S.cooldowns.vortex=S.vortexReadyAt;
  var b=S.boss,cx=KAIDO_ORBIT_CENTER_X,cy=KAIDO_ORBIT_CENTER_Y,approachMs=300;
  S.attack={type:"vortex",start:now,approachEnd:now+approachMs,spinStart:now+approachMs,end:now+approachMs+2000,spinEnd:now+approachMs+2000,cx:cx,cy:cy,originX:b.x,originY:b.y,launched:false};
  return true;
}
function attackGrab(now) {
  S.attack={type:"grabWarning",start:now,end:now+(S.artifactEquipped?430:500),tx:player().x,ty:player().y};
  aimGrabLine(S.attack);
  S.cooldowns.grab=now+(S.artifactEquipped?6000:10000); play("danger",true);
}
function aimGrabLine(a){
  // Обновляется только при видимом предупреждении. После этого вектор неизменен.
  a.tx=player().x;a.ty=player().y;
  a.ox=S.boss.x;a.oy=S.boss.y;
  var dx=a.tx-a.ox,dy=a.ty-a.oy,len=Math.hypot(dx,dy);
  a.dx=len>0.001?dx/len:0;a.dy=len>0.001?dy/len:1;
  var range=GRAB_SPEED*GRAB_DASH_MS/1000;
  if(a.dx>0)range=Math.min(range,(400-a.ox)/a.dx);
  if(a.dx<0)range=Math.min(range,(0-a.ox)/a.dx);
  if(a.dy>0)range=Math.min(range,(500-a.oy)/a.dy);
  if(a.dy<0)range=Math.min(range,(0-a.oy)/a.dy);
  a.range=Math.max(0,range);
  a.ex=a.ox+a.dx*a.range;a.ey=a.oy+a.dy*a.range;
}
function setBossOnOrbit(angle,dt,radiusScale,centerX,centerY){
  var b=S.boss,r=KAIDO_ORBIT_RADIUS*(radiusScale===undefined?1:radiusScale);
  var cx=centerX===undefined?KAIDO_ORBIT_CENTER_X:centerX,cy=centerY===undefined?KAIDO_ORBIT_CENTER_Y:centerY;
  b.x=cx+Math.cos(angle)*r;
  b.y=cy+Math.sin(angle)*r;
  // Разворачиваем модель по касательной, а не вращаем её вокруг собственной оси.
  var tangentX=-Math.sin(angle),tangentY=Math.cos(angle);
  turnBossTo(Math.atan2(tangentY,tangentX)-Math.PI/2,dt);
}
function getFuriousFlameDimensions(length){
  var im=gifNodes.furiousFlame,nw=im&&im.naturalWidth||3,nh=im&&im.naturalHeight||1;
  if(nw>=nh){var h=length*nh/nw;return {horizontal:true,width:length,height:h,crossWidth:h};}
  var w=length*nw/nh;return {horizontal:false,width:w,height:length,crossWidth:w};
}
function getFuriousFlameGeometry(a){
  var angle=Number(a.beamAngle)||0,bossAngle=angle-Math.PI/2,mouthOffset=THIRD_PHASE_BOSS_SIZE*.32;
  var origin={x:S.boss.x-Math.sin(bossAngle)*mouthOffset,y:S.boss.y+Math.cos(bossAngle)*mouthOffset};
  var dimensions=getFuriousFlameDimensions(250);
  return {origin:origin,end:{x:origin.x+Math.cos(angle)*250,y:origin.y+Math.sin(angle)*250},angle:angle,dimensions:dimensions,crossWidth:dimensions.crossWidth};
}
function pointSegmentDistance(px,py,x1,y1,x2,y2){
  var dx=x2-x1,dy=y2-y1,lengthSquared=dx*dx+dy*dy;
  var t=lengthSquared>0?clamp(((px-x1)*dx+(py-y1)*dy)/lengthSquared,0,1):0;
  return Math.hypot(px-(x1+dx*t),py-(y1+dy*t));
}
function getVortexSlashCenter(progress){
  // Только горизонтальное движение центра в верхней половине поля.
  // Центр: середина -> справа -> слева -> середина, с плавным разворотом.
  return {x:VORTEX_SLASH_CENTER_X+Math.sin(clamp(progress,0,1)*Math.PI*2)*VORTEX_SLASH_TRAVEL,y:VORTEX_SLASH_CENTER_Y};
}
function turnBossTo(angle,dt){
  var b=S.boss,delta=Math.atan2(Math.sin(angle-b.angle),Math.cos(angle-b.angle));
  b.angle+=delta*(1-Math.exp(-12*dt));
  b.angle=Math.atan2(Math.sin(b.angle),Math.cos(b.angle));
}
function aimBossAt(x,y,dt){
  var dx=x-S.boss.x,dy=y-S.boss.y;
  if(Math.hypot(dx,dy)>0.001)turnBossTo(Math.atan2(dy,dx)-Math.PI/2,dt);
}
function breathLine(a){
  // Та же геометрия, что и у прежнего луча и его хитбокса.
  var x=S.boss.x,y=S.boss.y+30,ex=a.type==="grabBreath"?200:a.targetX;
  var ey=S.boss.y+Math.max(70,500-S.boss.y-30);
  return {x:x,y:y,ex:ex,ey:ey};
}

function beginArtifactSequence(now,timestamp){
  if(S.artifactTriggered)return;
  S.artifactTriggered=true;S.artifactStage="approach";S.artifactStageAt=now;
  S.artifactBossFromX=S.boss.x;S.artifactBossFromY=S.boss.y;
  S.attack=null;S.dodge=null;S.invulnerable=true;S.boss.moveUntil=0;
  S.attacks.length=0;S.bullets.length=0;S.vortexHazards.length=0;S.beastFires.length=0;
  S.artifactSlashes.length=0;S.rings.length=0;S.dodgeTrails.length=0;
  S.player.vx=0;S.player.vy=0;touchPoint=null;
  S.nextAttackAt=now+1000000;S.nextShotAt=now+1000000;
  S.artifactMusicFadeOutAt=timestamp||performance.now();S.dialogue="";play("danger",true);
}
function equipArtifact(now){
  if(!S.artifactStage||S.artifactEquipped)return;
  S.artifactEquipped=true;S.artifactStage=null;S.dialogue="";
  // Отсчёт бонуса парирования начинается с момента получения пассивки.
  S.lastPlayerHitAt=now;
  S.player.vx=0;S.player.vy=0;touchPoint=null;
  S.player.hp=Math.min(S.player.maxHp,S.player.hp+S.player.maxHp*.25);
  S.hp=S.maxHp;S.lastDamageAt=0;S.invulnerable=false;S.dodge=null;S.attack=null;
  S.boss.moveUntil=0;S.boss.x=70;S.boss.y=78;
  S.firstAttackAt=now;S.firstAttackTimerAt=now;S.firstAttackTimerStarted=true;
  if((S.cooldowns.vortexSlash||0)>now)S.cooldowns.vortexSlash=Math.min(S.cooldowns.vortexSlash,now+7000);
  if((S.cooldowns.beastWill||0)>now)S.cooldowns.beastWill=Math.min(S.cooldowns.beastWill,now+4000);
  if((S.cooldowns.grab||0)>now)S.cooldowns.grab=Math.min(S.cooldowns.grab,now+6000);
  if((S.cooldowns.breath||0)>now)S.cooldowns.breath=Math.min(S.cooldowns.breath,now+4000);
  S.artifactOdenUntil=now+1500;S.artifactBurstAt=now;
  S.artifactSlashIndex=0;S.artifactNextSlashAt=now+1500;S.kenDashes=2;S.kenRechargeAt=[];S.kenDashReadyAt=0;S.kenDash=null;S.kenTrail=[];S.lastKenTapAt=0;S.lastKenTapPoint=null;S.parryCharges=3;S.parryMaxCharges=3;S.parryRechargeAt=[];S.parryReadyAt=0;S.superParryChargeMs=0;S.superParryUntil=0;S.superParrySlashBoostUntil=0;S.parryActive=false;S.parryActiveUntil=0;S.swordSwing=null;
  S.nextAttackAt=now+1000;S.nextShotAt=now+1240;
  S.artifactMusicResumeAt=performance.now()+5000;play("loot",true);
}
function beginThirdPhaseSequence(now){
  if(S.thirdPhaseStage)return;
  S.thirdPhaseStage="opening";S.thirdPhaseAt=now;S.thirdPhaseClicks=0;S.thirdPhaseClickDeadline=0;S.stunUntil=0;S.parryActive=false;S.parryActiveUntil=0;S.lastKenTapAt=0;S.lastKenTapPoint=null;
  S.attack=null;S.clubAngleOffset=0;S.attacks.length=0;S.bullets.length=0;S.vortexHazards.length=0;S.beastFires.length=0;S.artifactSlashes.length=0;S.swordSwing=null;S.dodge=null;S.kenDash=null;
  S.nextAttackAt=Infinity;S.nextShotAt=Infinity;S.player.vx=0;S.player.vy=0;resetKaidoPlayerInput();
  S.boss.x=200;S.boss.y=105;S.boss.angle=0;S.boss.moveUntil=0;S.boss.shakeUntil=0;
  S.thirdPhaseBossStartX=S.boss.x;S.thirdPhaseBossStartY=S.boss.y;
  S.thirdPhasePlayerStartX=S.player.x;S.thirdPhasePlayerStartY=S.player.y;
  S.thirdPhaseTargetPlayerX=200;S.thirdPhaseTargetPlayerY=300;
  S.dialogue="Ты сражался достойно";S.dialogueAt=now;S.dialogueIndex=0;
  S.invulnerable=true;setSkillControlsLocked(true);
}
function startThirdPhaseClicks(now){
  S.thirdPhaseStage="struggle";S.thirdPhaseAt=now;S.thirdPhaseClicks=0;S.thirdPhaseClickDeadline=now+7000;S.thirdPhaseSuppressClickUntil=0;S.thirdPhaseLastClickAt=0;
  S.thirdPhaseTextUntil=now+3000;S.thirdPhaseSparks=[];S.dialogue="";
  S.player.x=200;S.player.y=405;S.player.vx=0;S.player.vy=0;
}
function registerThirdPhaseClick(pos,now){
  if(S.thirdPhaseStage!=="struggle"||now>S.thirdPhaseClickDeadline)return;
  S.thirdPhaseClicks=Math.min(50,S.thirdPhaseClicks+1);S.thirdPhaseLastClickAt=now;S.thirdPhaseCounterUntil=now+750;
  S.thirdPhaseSparks.push({x:pos.x,y:pos.y,at:now,seed:Math.random()*6.28});
  if(typeof playArenaSound==="function"){playArenaSound(620+Math.floor(Math.random()*4)*55,"square",.09,.85);playArenaSound(1050,"square",.055,.32);}
  if(S.thirdPhaseClicks>=50){
    hideGif("breath");S.thirdPhaseStage="dash";S.thirdPhaseAt=now;S.thirdPhaseImpactAt=0;S.thirdPhaseCrossed=false;S.thirdPhaseCrossAt=0;S.thirdPhaseHurtUntil=0;
    S.thirdPhasePlayerStartX=S.player.x;S.thirdPhasePlayerStartY=S.player.y;
    S.thirdPhaseBossStartX=S.boss.x;S.thirdPhaseBossStartY=S.boss.y;
    S.dialogue="";S.thirdPhaseTextUntil=0;
  }
}
function updateThirdPhaseSequence(now,dt){
  var stage=S.thirdPhaseStage,p=S.player;
  if(stage==="opening"){
    p.vx=0;p.vy=0;
    var elapsed=now-S.thirdPhaseAt;
    if(elapsed<900){S.boss.x=200;S.boss.y=105;p.x=200;p.y=300;}
    if(elapsed>=2000&&!S.thirdPhaseBreathStarted){
      S.thirdPhaseBreathStarted=true;S.thirdPhaseBreathAt=now;S.thirdPhaseStage="breath";S.thirdPhaseAt=now;
      restartGif("furiousFlame");play("transitionFlame",true);
    }
  }else if(stage==="breath"){
    p.x=200;p.y=300;p.vx=0;p.vy=0;
    if(now-S.thirdPhaseAt>=1200){
      S.thirdPhaseStage="knockback";S.thirdPhaseAt=now;S.thirdPhaseKnockFromY=p.y;S.dialogue="";
      S.parryFlashX=p.x;S.parryFlashY=p.y;S.parryAnimUntil=now+400;
      var parries=["parry1","parry2","parry3"];play(parries[Math.floor(Math.random()*parries.length)],true);
    }
  }else if(stage==="knockback"){
    var t=clamp((now-S.thirdPhaseAt)/350,0,1);p.x=200;p.y=300+115*t;p.vx=0;p.vy=0;
    if(now-S.thirdPhaseAt>=1000){S.dialogue="";S.thirdPhaseStage="struggleIntro";S.thirdPhaseAt=now;}
  }else if(stage==="struggleIntro"){
    p.vx=0;p.vy=0;if(now-S.thirdPhaseAt>=1000)startThirdPhaseClicks(now);
  }else if(stage==="struggle"){
    p.vx=0;p.vy=0;
    if(now>=S.thirdPhaseClickDeadline&&S.thirdPhaseClicks<50){
      S.thirdPhaseStage="failed";S.thirdPhaseAt=now;S.hp=Math.min(S.maxHp,S.hp+S.maxHp*.15);hideGif("breath");
    }
  }else if(stage==="failed"){
    if(now-S.thirdPhaseAt>=1200){
      S.thirdPhaseStage=null;S.invulnerable=false;S.attack=null;S.nextAttackAt=now+500;S.nextShotAt=now+240;
      S.artifactNextSlashAt=now+1500;S.thirdPhaseBreathStarted=false;S.dialogue="";hideGif("breath");releaseThirdPhaseControlLocks();setSkillControlsLocked(false);
    }
  }else if(stage==="dash"){
    var travel=clamp((now-S.thirdPhaseAt)/650,0,1),ease=travel*travel*(3-2*travel),previousY=p.y;
    p.x=200;p.y=S.thirdPhasePlayerStartY+(-115-S.thirdPhasePlayerStartY)*ease;p.vx=0;p.vy=0;
    if(!S.thirdPhaseCrossed&&previousY>S.boss.y&&p.y<=S.boss.y){
      S.thirdPhaseCrossed=true;S.thirdPhaseVisualHpOverride=0;S.thirdPhaseCrossAt=now;S.thirdPhaseHurtUntil=now+650;S.lastDamageAt=now;S.thirdPhaseImpactAt=now+500;
      play("critical",true);
    }
    if(S.thirdPhaseCrossed&&now>=S.thirdPhaseImpactAt&&!S.thirdPhaseNitoryuAt)S.thirdPhaseNitoryuAt=now;
    if(S.thirdPhaseNitoryuAt&&now-S.thirdPhaseCrossAt>=2500){
      S.thirdPhaseStage="fall";S.thirdPhaseAt=now;S.thirdPhaseFallStartX=S.boss.x;S.thirdPhaseNitoryuAt=0;p.x=200;p.y=405;S.boss.shakeUntil=now+500;
    }
  }else if(stage==="fall"){
    var fallProgress=clamp((now-S.thirdPhaseAt)/380,0,1),fallEase=fallProgress*fallProgress*(3-2*fallProgress);
    S.boss.x=(S.thirdPhaseFallStartX||200)+42*fallEase;S.boss.angle=(Math.PI/2)*fallEase;
    if(now-S.thirdPhaseAt>=3000){S.thirdPhaseStage="transform";S.thirdPhaseAt=now;S.boss.angle=0;S.boss.y=105;S.boss.scale=1;S.dragon=false;S.thirdPhaseHybrid=true;restartGif("transform");}
  }else if(stage==="transform"){
    if(now-S.thirdPhaseAt>=1000){hideGif("transform");S.thirdPhaseStage="reveal1";S.thirdPhaseAt=now;S.dialogue="Ты меня развеселил. Но пора тебе узнать";S.dialogueAt=now;S.dialogueIndex=0;}
  }else if(stage==="reveal1"){
    /* Диалог ждёт явного нажатия игрока. */
  }else if(stage==="reveal2"){
    if(S.thirdPhaseContinueAt&&now>=S.thirdPhaseContinueAt){
      S.thirdPhaseStage=null;S.thirdPhaseAt=now;S.dialogue="";S.parryMaxCharges=4;S.hybridDodgeCharges=2;S.hybridDodgeRechargeAt=[];S.hybridDodgeCooldownUntil=0;S.hybridDodge=null;S.hybridDodgeInvulnerableUntil=0;S.phase="combat";S.stunUntil=0;S.parryActive=false;S.parryActiveUntil=0;S.lastKenTapAt=0;S.lastKenTapPoint=null;S.bottomPresenceMs=0;S.beastWillChanceBoostUntil=0;S.beastWillChanceBoostMultiplier=1;S.forceBeastWill=false;releaseThirdPhaseControlLocks();S.hp=S.maxHp*.50;S.thirdPhaseVisualHpOverride=null;S.dragon=false;S.boss.angle=0;S.boss.scale=1;S.thirdPhaseHybrid=true;S.thirdPhaseComplete=true;S.artifactNextSlashAt=now+1500;S.nextAttackAt=now;S.nextShotAt=now+240;S.invulnerable=false;S.thirdPhaseBreathStarted=false;hideGif("breath");setSkillControlsLocked(false);
    }
  }
}
function drawThirdPhaseFlameUnderlay(){
  if(!S||["breath","knockback","struggleIntro","struggle"].indexOf(S.thirdPhaseStage)<0)return;
  var im=gifNodes.furiousFlame;
  if(!im||!im.complete||!im.naturalWidth||!im.naturalHeight)return;
  // Рисуем текущий кадр GIF прямо на canvas до всех моделей и эффектов.
  // Сохраняем пропорции исходной анимации.
  var x=S.boss.x-145,y=S.boss.y+18,boxW=290,boxH=340;
  var scale=Math.min(boxW/im.naturalWidth,boxH/im.naturalHeight);
  var w=im.naturalWidth*scale,h=im.naturalHeight*scale;
  ctx.save();ctx.globalAlpha=1;
  ctx.drawImage(im,x+(boxW-w)/2,y+(boxH-h)/2,w,h);
  ctx.restore();
}
function drawThirdPhaseScene(now){
  var st=S.thirdPhaseStage;if(!st)return;
  var p=S.player;
  if(st==="opening"||st==="breath"||st==="knockback"){
    if(S.dialogue&&now-S.dialogueAt<5000)drawThirdDialogue(S.dialogue,now);
    if(st==="knockback"&&now<S.parryAnimUntil){var z=p.size*5.2;image("parryFlash",p.x-z/2,p.y-z/2,z,z,1);}
  }
  if(st==="breath"||st==="knockback"||st==="struggleIntro"||st==="struggle"){
    hideGif("breath");hideGif("furiousFlame");
  }else{hideGif("breath");hideGif("furiousFlame");}
  if(st==="struggle"||st==="failed"){
    if(st==="struggle"){
      var progress=S.thirdPhaseClicks/50,shake=Math.sin(now*.07)*2.5;
      var willSize=p.size*(2+progress*4);
      image("will",p.x-willSize/2+shake,p.y-willSize/2,willSize,willSize,1);

      S.thirdPhaseSparks=S.thirdPhaseSparks.filter(function(q){return now-q.at<360;});
      S.thirdPhaseSparks.forEach(function(q){var age=(now-q.at)/360,rad=4+age*7;ctx.save();ctx.globalAlpha=1-age;ctx.strokeStyle="#fff4a8";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x-rad,q.y);ctx.lineTo(q.x+rad,q.y);ctx.moveTo(q.x,q.y-rad);ctx.lineTo(q.x,q.y+rad);ctx.stroke();ctx.restore();});
    }else{text("КАЙДО ВОССТАНАВЛИВАЕТ СИЛЫ",200,235,16,"#ffb35a");}
  }
  if(st==="dash"){
    var z=p.size*2;image("oden",p.x-z/2,p.y-z/2,z,z,.25);
    var w=p.size*(2+Math.min(1,S.thirdPhaseClicks/50)*4);
    var wob=Math.sin(now*.09)*3;image("will",p.x-w/2+wob,p.y-w/2,w,w,1);
    if(S.thirdPhaseNitoryuAt){
      var pulseFrame=Math.floor((now-S.thirdPhaseNitoryuAt)/45),pulse=(pulseFrame%2===0)?1.2:.82;
      var ns=p.size*8.6*pulse,jx=Math.sin(pulseFrame*13.7)*p.size*.55,jy=Math.cos(pulseFrame*9.3)*p.size*.38;
      image("nitoryu",S.boss.x-ns/2-p.size*1.2+jx,S.boss.y-ns/2+p.size*.95+jy,ns,ns,1);
    }
  }
  if(st==="transform"){showGif("transform",S.boss.x-95,S.boss.y-95,190,190,1);}
  if(st==="reveal1"||st==="reveal2"){drawThirdDialogue(S.dialogue,now);}
  if(st==="phase3ready"){text(" ",200,200,1);}
}
function advanceThirdPhaseDialogue(now){
  if(S.thirdPhaseStage==="reveal1"){
    S.thirdPhaseStage="reveal2";S.thirdPhaseAt=now;S.dialogue="Узнать почему меня называют Король зверей.";S.dialogueAt=now;S.dialogueIndex=0;S.thirdPhaseContinueAt=0;S.thirdPhaseVisualHpOverride=S.maxHp*.5;
  }else if(S.thirdPhaseStage==="reveal2"){
    S.thirdPhaseContinueAt=now;
  }
}
function drawThirdDialogue(value,now){
  var shown=Math.min(value.length,Math.floor((now-S.dialogueAt)/20));
  ctx.save();ctx.fillStyle="rgba(0,0,0,.84)";ctx.fillRect(20,60,360,46);ctx.strokeStyle="#d3a85d";ctx.strokeRect(20,60,360,46);
  text(value.slice(0,shown),200,88,13,"#fff");ctx.restore();
}

function updateArtifactSequence(now,dt){
  if(!S.artifactStage)return;
  if(S.artifactStage==="approach"){
    var t=clamp((now-S.artifactStageAt)/650,0,1),e=t*t*(3-2*t);
    S.boss.x=S.artifactBossFromX+(70-S.artifactBossFromX)*e;S.boss.y=S.artifactBossFromY+(78-S.artifactBossFromY)*e;
    if(t>=1){S.artifactStage="lightning";S.artifactStageAt=now;}
  }else if(S.artifactStage==="lightning"){
    if(now-S.artifactStageAt>=1250){S.artifactStage="artifact";S.artifactSpawnAt=now;S.artifactStageAt=now;}
  }else if(S.artifactStage==="artifact"){
    if(now-S.artifactSpawnAt>=2000){S.artifactStage="dialogue";say("Не может быть... Тебе это все равно не поможет!",now);S.artifactReadyAt=now+2000;}
  }else if(S.artifactStage==="dialogue"){
    if(now>=S.artifactReadyAt){S.artifactStage="ready";S.artifactAutoEquipAt=now+5000;S.player.vx=0;S.player.vy=0;}
  }else if(S.artifactStage==="ready"){
    var p=S.player,artifactY=250+Math.sin((now-S.artifactReadyAt)*.004)*4;
    if(Math.hypot(p.x-200,p.y-artifactY)<=p.size+12||now>=S.artifactAutoEquipAt)equipArtifact(now);
  }
}
function drawArtifactBolt(x,endY,seed,alpha){
  var pts=[],segments=12;
  for(var i=0;i<=segments;i++){var t=i/segments,bend=(i===0||i===segments)?0:(Math.sin(seed+i*2.37)*13+Math.sin(seed*.37+i*4.1)*5);pts.push({x:x+bend,y:endY*t});}
  ctx.save();ctx.globalAlpha=alpha;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(var j=1;j<pts.length;j++)ctx.lineTo(pts[j].x,pts[j].y);
  ctx.strokeStyle="#ff1828";ctx.shadowColor="#ff0018";ctx.shadowBlur=22;ctx.lineWidth=12;ctx.stroke();
  ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(var k=1;k<pts.length;k++)ctx.lineTo(pts[k].x,pts[k].y);
  ctx.strokeStyle="#000000";ctx.shadowColor="#000000";ctx.shadowBlur=5;ctx.lineWidth=5.5;ctx.stroke();ctx.restore();
}
function drawArtifactBurst(now){
  if(!S.artifactBurstAt||now-S.artifactBurstAt>520)return;
  var t=clamp(1-(now-S.artifactBurstAt)/520,0,1),cx=S.player.x,cy=S.player.y,minOffset=S.player.size+6;
  for(var i=0;i<7;i++){
    var a=i*Math.PI*2/7+(i%2)*.16,offset=minOffset+(i%3)*4,len=18+(i%3)*5;
    var ox=cx+Math.cos(a)*offset,oy=cy+Math.sin(a)*offset;
    ctx.save();ctx.globalAlpha=t;ctx.translate(ox,oy);ctx.rotate(a+Math.PI/2);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(5,-len*.35);ctx.lineTo(-2,-len*.65);ctx.lineTo(2,-len);
    ctx.strokeStyle="#ff1c2d";ctx.shadowColor="#ff0018";ctx.shadowBlur=12;ctx.lineWidth=5;ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(5,-len*.35);ctx.lineTo(-2,-len*.65);ctx.lineTo(2,-len);
    ctx.strokeStyle="#000";ctx.shadowBlur=2;ctx.lineWidth=2.2;ctx.stroke();ctx.restore();
  }
}
function drawArtifactScene(now){
  if(!S.artifactStage&&!S.artifactEquipped)return;
  if(S.artifactStage==="approach"){
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 34px Arial";ctx.lineWidth=5;ctx.strokeStyle="#000";ctx.strokeText("!",S.boss.x,S.boss.y+58);ctx.fillStyle="#ff3030";ctx.shadowColor="#ff0018";ctx.shadowBlur=14;ctx.fillText("!",S.boss.x,S.boss.y+58);ctx.restore();
  }
  if(S.artifactStage==="lightning"){var elapsed=now-S.artifactStageAt;for(var i=0;i<3;i++){var age=elapsed-i*300;if(age>=0&&age<260)drawArtifactBolt(188+i*12,250,31+i*7,clamp(1-age/260,0,1));}}
  if(S.artifactStage==="artifact"||S.artifactStage==="dialogue"||S.artifactStage==="ready"){
    var ready=S.artifactStage==="ready",bob=ready?Math.sin((now-S.artifactReadyAt)*.004)*4:0;
    if(ready){var glow=ctx.createRadialGradient(200,265,2,200,265,35);glow.addColorStop(0,"rgba(255,230,110,.65)");glow.addColorStop(.55,"rgba(255,190,35,.25)");glow.addColorStop(1,"rgba(255,170,0,0)");
      ctx.save();ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(200,265,35,13,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="rgba(255,224,112,.7)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(200,265,22,7,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
    var z=Math.max(27,S.player.size*4.5);ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";image("artifact",200-z/2,250+bob-z/2,z,z,1);ctx.restore();
  }
  drawArtifactBurst(now);
}

function updateKenCharges(now){
  if(!S.artifactEquipped)return;
  if(S.thirdPhaseHybrid){for(var hd=S.hybridDodgeRechargeAt.length-1;hd>=0;hd--)if(now>=S.hybridDodgeRechargeAt[hd]){S.hybridDodgeCharges=Math.min(2,S.hybridDodgeCharges+1);S.hybridDodgeRechargeAt.splice(hd,1);}}
  for(var i=S.kenRechargeAt.length-1;i>=0;i--)if(now>=S.kenRechargeAt[i]){S.kenDashes=Math.min(2,S.kenDashes+1);S.kenRechargeAt.splice(i,1);}
  for(var j=S.parryRechargeAt.length-1;j>=0;j--)if(now>=S.parryRechargeAt[j]){S.parryCharges=Math.min(S.parryMaxCharges||3,S.parryCharges+1);S.parryRechargeAt.splice(j,1);}
}
function startKenDash(target,now){
  if(!S.artifactEquipped||S.artifactStage||S.parryActive||S.kenDashes<=0||S.kenDash||now<S.kenDashReadyAt||now<S.stunUntil)return false;
  var p=S.player,dx=target.x-p.x,dy=target.y-p.y,dist=Math.hypot(dx,dy);if(dist<8)return false;
  var travel=Math.min(112,dist),tx=clamp(p.x+dx/dist*travel,p.size,400-p.size),ty=clamp(p.y+dy/dist*travel,32+p.size,478-p.size);
  S.kenDashes--;S.kenRechargeAt.push(now+10000);S.kenDashReadyAt=now+1000;S.kenDash={start:now,end:now+400,fromX:p.x,fromY:p.y,toX:tx,toY:ty};
  p.vx=0;p.vy=0;p.invulnUntil=Math.max(p.invulnUntil||0,now+200);touchPoint=null;return true;
}
function updateKenDash(now){
  var d=S.kenDash,p=S.player;if(!d)return;var t=clamp((now-d.start)/400,0,1),e=t*t*(3-2*t);
  p.x=d.fromX+(d.toX-d.fromX)*e;p.y=d.fromY+(d.toY-d.fromY)*e;p.vx=0;p.vy=0;
  S.kenTrail.push({x:p.x,y:p.y,life:260});if(S.kenTrail.length>14)S.kenTrail.shift();
  if(now>=d.end){p.x=d.toX;p.y=d.toY;S.kenDash=null;}
}
function handleKenTap(target,now){
  if(!S.artifactEquipped||S.artifactStage||S.parryActive||now<S.stunUntil)return;
  var last=S.lastKenTapAt,prev=S.lastKenTapPoint;
  if(last&&now-last<=320&&prev){S.lastKenTapAt=0;S.lastKenTapPoint=null;startKenDash(target,now);}
  else{S.lastKenTapAt=now;S.lastKenTapPoint=target;}
}
function tryArtifactParry(x,y,source,kind,now){
  if(!S.artifactEquipped||S.artifactStage||S.parryCharges<=0||now<S.parryReadyAt||S.parryActive||S.kenDash)return false;
  var p=S.player;
  // Для молнии область парирования должна пересечься с самой отметкой,
  // а не сравниваться с NaN из отсутствующего source.size.
  var sourceRadius=kind==="vortex"?VORTEX_HIT_RADIUS:
    (Number(source.hitRadius)||Number(source.size)*.5||Number(source.radius)||0);
  var reach=p.size*1.5+sourceRadius;
  if(Math.hypot(x-p.x,y-p.y)>reach||source.parryChecked)return false;
  source.parryChecked=true;
  // Суперпэрри: фиксированное окно повышенного шанса; успешные парирования продлевают его.
  var superParry=S.superParryUntil>now;
  var parryChance=S.testSlashBoostUntil>now?1:(S.thirdPhaseHybrid?(superParry?.80:.50):(superParry?.50:.15));
  if(Math.random()>=parryChance)return false;
  S.parryCharges--;
  // Каждый успешный парри начинает восстановление потраченного заряда.
  S.parryRechargeAt.push(now+(S.thirdPhaseHybrid?4000:7000));
  if(superParry){
    S.superParryUntil+=kind==="lightning"?2000:1500;
    // Ускоряем ближайший по времени восстанавливающийся заряд на 2 секунды.
    var rechargeIndex=-1,rechargeAt=Infinity;
    for(var r=0;r<S.parryRechargeAt.length;r++)if(S.parryRechargeAt[r]<rechargeAt){rechargeAt=S.parryRechargeAt[r];rechargeIndex=r;}
    if(rechargeIndex>=0)S.parryRechargeAt[rechargeIndex]=Math.max(now,S.parryRechargeAt[rechargeIndex]-2000);
  }
  S.parryReadyAt=now+400;S.parryActive=true;S.parryActiveUntil=now+400;
  S.parryAnimUntil=now+400;
  var frontDx=x-p.x,frontDy=y-p.y,frontLen=Math.hypot(frontDx,frontDy)||1;
  S.parryFlashX=p.x+frontDx/frontLen*p.size*1.35;S.parryFlashY=p.y+frontDy/frontLen*p.size*1.35;
  S.swordSwing={type:"both",start:now,duration:480};
  play(["parry1","parry2","parry3"][Math.floor(Math.random()*3)],true);return true;
}
function drawKenTrail(){
  if(!S.kenTrail)return;
  for(var i=S.kenTrail.length-1;i>=0;i--){var q=S.kenTrail[i];q.life-=16.7;if(q.life<=0){S.kenTrail.splice(i,1);continue;}
    ctx.save();ctx.globalAlpha=clamp(q.life/260,0,1)*.34;ctx.fillStyle="#ff2638";ctx.shadowColor="#ff2638";ctx.shadowBlur=10;ctx.beginPath();ctx.arc(q.x,q.y,S.player.size*.9,0,Math.PI*2);ctx.fill();ctx.restore();}
}
function drawArtifactSkillDots(){
  if(!S.artifactEquipped)return;var p=S.player,x=p.x,y=p.y+p.size+8;
  function dots(count,max,color,yy){for(var i=0;i<max;i++){ctx.save();ctx.fillStyle=i<count?color:"rgba(80,80,90,.32)";ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=.7;ctx.beginPath();ctx.arc(x+(i-(max-1)/2)*7,yy,2.4,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}}
  dots(S.parryCharges,S.parryMaxCharges||3,S.superParryUntil>S.now?"#a855f7":"#35aaff",y);dots(S.kenDashes,2,"#ff394b",y+7);
}

function drawArtifactSwords(p){
  var sw=S.swordSwing,elapsed=sw?S.now-sw.start:9999;
  if(!S.artifactEquipped)return;
  var z=p.size*2.15,activeSwing=!!(sw&&elapsed>=0&&elapsed<=sw.duration&&!S.thirdPhaseStage);
  function swing(side){if(!activeSwing||!(sw.type==="both"||sw.type===side))return 0;var peak=side==="left"?Math.PI/2:-Math.PI/2,t=clamp(elapsed/180,0,1);if(elapsed>180)t=1-clamp((elapsed-180)/300,0,1);return peak*t;}
  image("sword1",-p.size*2.65,-z*.52,z,z,1,swing("left"));image("sword2",p.size*.5,-z*.52,z,z,1,swing("right"));
}
function drawArtifactOden(p){
  var remaining=S.artifactOdenUntil-S.now;
  if(remaining<=0)return;
  var t=clamp(1-remaining/1500,0,1),ease=t*t*(3-2*t);
  // За 1.5 секунды оверлей Одэна уменьшается с 3 размеров игрока и плавно исчезает.
  var scale=3-2*ease,alpha=1-ease,z=p.size*2*scale;
  image("oden",-z/2,-z/2,z,z,alpha);
}
function spawnArtifactSlash(type){
  var p=S.player,b=S.boss,angle=Math.atan2(b.y-p.y,b.x-p.x),speed=type===3?300:270;
  var boosted=(S.superParrySlashBoostUntil||0)>S.now,damage=(type===3?1250:800)*(boosted?1.25:1);
  S.swordSwing={type:type===1?"left":(type===2?"right":"both"),start:S.now,duration:480};
  S.artifactSlashes.push({type:type,x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,speed:speed,baseSpeed:speed,
    turnRate:type===3?.07:0,damage:damage,boosted:boosted,shakeSeed:Math.random()*Math.PI*2,radius:type===3?18:11,size:type===3?p.size*4.4:p.size*2.2,life:0,delay:.14,hitBoss:false,passedThrough:[]});
}
function applyArtifactDamage(amount){
  if(!S.artifactEquipped||S.dodge||S.invulnerable||S.phase!=="combat"||S.parryActive||S.kenDash)return false;
  var testDamageActive=S.testSlashBoostUntil>S.now;
  if(testDamageActive)amount=S.maxHp*.20;
  var oldHp=S.hp,hpFloor=S.thirdPhaseComplete?0:S.maxHp*.10;
  S.hp=Math.max(hpFloor,oldHp-Math.max(1,Math.floor(amount)));S.lastDamageAt=S.now;S.shake=Math.max(S.shake||0,5);
  if(S.hp<oldHp&&typeof playArenaSound==="function")playArenaSound(1400,"square",.08,.056);
  if(!S.thirdPhaseComplete&&S.hp<=hpFloor+0.001&&!S.thirdPhaseStage){S.hp=hpFloor;beginThirdPhaseSequence(S.now);}
  if(S.thirdPhaseComplete&&S.hp<=1){S.hp=0;S.phase="won";}
  return true;
}
function updateArtifactSlashes(now,dt){
  if(!S.artifactEquipped)return;
  var pauseSlashes=!!(S.artifactStage||S.thirdPhaseStage||S.parryActive||S.kenDash||S.dodge||!combat()||now<S.stunUntil);
  if(pauseSlashes){if(S.artifactNextSlashAt)S.artifactNextSlashAt+=dt*1000;return;}
  if(now>=S.artifactNextSlashAt){var type=(S.artifactSlashIndex%3)+1;spawnArtifactSlash(type);S.artifactSlashIndex++;S.artifactNextSlashAt=now+(type===3?2000:1500);}
  for(var i=S.artifactSlashes.length-1;i>=0;i--){
    var q=S.artifactSlashes[i];if(q.delay>0){q.delay=Math.max(0,q.delay-dt);continue;}
    if(q.type===3){var desired=Math.atan2(S.boss.y-q.y,S.boss.x-q.x),angle=Math.atan2(q.vy,q.vx),delta=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle));angle+=clamp(delta,-q.turnRate*dt,q.turnRate*dt);q.vx=Math.cos(angle)*q.speed;q.vy=Math.sin(angle)*q.speed;}
    // Tusk mark bends every player-fired artifact slash toward the marked boss.
    if(typeof window.MBJohnnyTuskGuideProjectile==="function")window.MBJohnnyTuskGuideProjectile(q,dt);
    q.x+=q.vx*dt;q.y+=q.vy*dt;q.life+=dt;var removed=false;
    for(var j=S.attacks.length-1;j>=0;j--){var enemy=S.attacks[j],rr=q.radius+(enemy.hitRadius||enemy.size*.5);
      if(q.passedThrough.indexOf(enemy)>=0||Math.hypot(q.x-enemy.x,q.y-enemy.y)>rr)continue;
      if(enemy.kind==="thirdWhirl"){if(q.type===3){S.attacks.splice(j,1);q.passedThrough.push(enemy);continue;}if(Math.random()<.30){q.vx=-q.vx;q.vy=-q.vy;}q.passedThrough.push(enemy);continue;}
      if(enemy.kind==="thirdSection"){if(q.type===3){S.attacks.splice(j,1);}q.passedThrough.push(enemy);continue;}
      if(Math.random()<(q.type===3?.5:.30)){S.attacks.splice(j,1);if(q.type===3)q.speed=Math.max(q.baseSpeed*.5,q.speed*.92);else{S.artifactSlashes.splice(i,1);removed=true;}break;}
      q.passedThrough.push(enemy);
    }
    if(removed)continue;
    if(!q.hitBoss&&!S.dodge&&!S.invulnerable&&!(S.thirdPhaseHybrid&&now<S.hybridDodgeInvulnerableUntil)&&Math.hypot(q.x-S.boss.x,q.y-S.boss.y)<=q.radius+bossRadius()){
      if(!tryBossDodge(now)){applyArtifactDamage(q.damage);q.hitBoss=true;if(q.type!==3){S.artifactSlashes.splice(i,1);continue;}}
    }
    if(q.life>5||q.x<-q.radius||q.x>400+q.radius||q.y<-q.radius||q.y>500+q.radius)S.artifactSlashes.splice(i,1);
  }
}
function drawArtifactSlashes(){
  if(!S.artifactSlashes||!S.artifactSlashes.length)return;
  S.artifactSlashes.forEach(function(q){var angle=Math.atan2(q.vy,q.vx);
    if(q.type===3){
      var jitter=q.boosted?Math.sin(S.now*.075+(q.shakeSeed||0))*2.5:0;
      image("playerSlash",q.x-q.size/2+jitter,q.y-q.size/2-jitter,q.size,q.size,1,angle+Math.PI/2);
      return;
    }
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(angle+Math.PI);ctx.strokeStyle=q.boosted?"#FFA500":"#D5F9FF";ctx.shadowColor=q.boosted?"#FFA500":"#D5F9FF";ctx.shadowBlur=13;ctx.lineWidth=3.2;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-8,-16);ctx.quadraticCurveTo(-22,0,-8,16);ctx.stroke();ctx.strokeStyle="rgba(255,255,255,.9)";ctx.shadowBlur=4;ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(-8,-16);ctx.quadraticCurveTo(-22,0,-8,16);ctx.stroke();ctx.restore();
  });
}

function chooseAttack(now) {
  if(S.attack)return;
  var close=Math.hypot(player().x-S.boss.x,player().y-S.boss.y)<105;
  var noDamage=now-(S.lastPlayerHitAt||S.started)>4000;
  var thirdPhase=!!S.thirdPhaseHybrid;
  function canUse(type){return S.lastAttackType!==type;}
  function start(type,fn){fn(now);S.lastAttackType=type;S.attackCount++;if(!S.firstAttackAt)S.firstAttackAt=now;}
  if(S.attackCount===0){
    if(thirdPhase){start("roar",attackRoar);return;}
    var firstType=Math.random()<.5?"vortexSlash":"roar";
    if(!canUse(firstType))firstType=firstType==="roar"?"vortexSlash":"roar";
    start(firstType,firstType==="roar"?attackRoar:attackVortexSlash);return;
  }
  // В третьей фазе Рёв с ударными волнами гарантированно следующий,
  // когда закончилась текущая атака и игрок находится на верхней половине.
  if(thirdPhase&&player().y<250){start("rumble",attackRumble);return;}
  if(thirdPhase&&!S.hybridDodge&&now>=(S.cooldowns.furiousFlame||0)&&Math.random()<.30){start("furiousFlame",attackThirdPhaseFuriousFlame);return;}
  if(thirdPhase){
    var thirdAttackRoll=Math.random()*100;
    if(thirdAttackRoll<30&&now>=(S.cooldowns.thirdVortex||0)){start("thirdVortex",function(t){attackThirdPhaseMaceWindup("thirdVortexWindup",t);});return;}
    if(thirdAttackRoll>=30&&thirdAttackRoll<60&&now>=(S.cooldowns.thirdWhirl||0)){start("thirdWhirl",function(t){attackThirdPhaseMaceWindup("thirdWhirlWindup",t);});return;}
    if(thirdAttackRoll>=60&&thirdAttackRoll<85&&now>=(S.cooldowns.thirdSection||0)){start("thirdSection",attackThirdPhaseSection);return;}
  }
  var inBottomTriggerZone=(S.bottomPresenceMs||0)>=(thirdPhase?700:1500);
  var baseBeastWillChance=S.artifactEquipped?BEAST_WILL_BASE_CHANCE:BEAST_WILL_BASE_CHANCE_BEFORE_ARTIFACT;
  var bottomBoost=inBottomTriggerZone?(S.artifactEquipped?2:3):1;
  var beastWillChance=baseBeastWillChance*bottomBoost;
  if(thirdPhase)beastWillChance=player().y>=400?1:(player().y>=300?.5:baseBeastWillChance);
  if(now<(S.beastWillChanceBoostUntil||0))beastWillChance=Math.max(beastWillChance,baseBeastWillChance*(S.beastWillChanceBoostMultiplier||1));
  if(S.forceBeastWill&&canUse("beastWill")&&now>=(S.cooldowns.beastWill||0)){S.forceBeastWill=false;start("beastWill",attackBeastWill);return;}
  if(beastWillChance>=1&&canUse("beastWill")&&now>=(S.cooldowns.beastWill||0)){start("beastWill",attackBeastWill);return;}
  if(!thirdPhase&&noDamage&&canUse("grab")&&now>=(S.cooldowns.grab||0)){start("grab",attackGrab);return;}
  if(canUse("beastWill")&&now>=(S.cooldowns.beastWill||0)&&Math.random()<beastWillChance){start("beastWill",attackBeastWill);return;}
  if(!thirdPhase&&canUse("rumble")&&player().y<250&&now>=(S.cooldowns.rumble||0)&&now>=(S.rumbleRollAfter||0)){
    if(Math.random()<.5){start("rumble",attackRumble);return;}
    S.rumbleRollAfter=now+1000;
  }
  var options=[];
  if(!thirdPhase&&canUse("vortexSlash")&&now>=(S.cooldowns.vortexSlash||0))options.push({w:20,type:"vortexSlash",fn:attackVortexSlash});
  if(canUse("roar")&&now>=(S.cooldowns.roar||0))options.push({w:35*(now<(S.roarBoostUntil||0)?2:1),type:"roar",fn:attackRoar});
  if(!thirdPhase&&canUse("breath")&&S.lastAttackType!=="grab"&&now>=(S.cooldowns.breath||0))options.push({w:close?50:10,type:"breath",fn:attackBreath});
  if(!thirdPhase&&canUse("vortex")&&now>=Math.max(S.cooldowns.vortex||0,S.vortexReadyAt||0))options.push({w:30,type:"vortex",fn:attackVortex});
  if(!thirdPhase&&canUse("grab")&&now>=(S.cooldowns.grab||0))options.push({w:noDamage?30:10,type:"grab",fn:attackGrab});
  if(!options.length){S.nextAttackAt=now+300;return;}
  var total=options.reduce(function(a,b){return a+b.w;},0),roll=Math.random()*total;
  for(var i=0;i<options.length;i++){roll-=options[i].w;if(roll<=0){start(options[i].type,options[i].fn);if(options[i].type==="breath")S.cooldowns.breath=now+(S.artifactEquipped?4000:7000);return;}}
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
  dmg=Math.max(1,Math.floor(dmg));
  if(typeof window.MBJohnnyHorseSplitDamage==="function"){
    var horseSplit=window.MBJohnnyHorseSplitDamage(dmg);
    if(horseSplit&&horseSplit.applied)dmg=horseSplit.playerDamage;
  }
  p.hp=Math.max(0,p.hp-dmg);p.invulnUntil=S.now+(source&&source.type==="thirdFuriousFlame"?650:750);
  if(typeof playArenaSound==="function"){playArenaSound(60,"sawtooth",.5,.105);playArenaSound(80,"sawtooth",.5,.14);}
  if(antiHeal)S.antiHealUntil=S.now+5000;
  S.lastPlayerHitAt=S.now;if(!(S.superParryUntil>S.now))S.superParryChargeMs=0;S.shake=8;S.flash=6;S.flashColor="#ff4444";
  if(typeof onTakabaDamageTaken==="function")onTakabaDamageTaken(dmg);
  context().spawnFloatingText(p.x,p.y-20,"-"+dmg,"#ff6666");
  if(p.hp<=0){
    if(typeof _superState!=="undefined"&&_superState.dandyAutoRevive){_superState.dandyAutoRevive=false;p.hp=Math.ceil(p.maxHp*.5);}
    else if(typeof window.MBTryMarkResurrection==="function"){var restored=window.MBTryMarkResurrection(p.maxHp);if(restored>0)p.hp=restored;}
    if(p.hp<=0)S.phase="lost";
  }
  updateHud();return true;
}
function hitCheck(x,y,r) {
  var p=player();
  var playerHitbox=typeof window.MBGurrenGetHitboxRadius==="function"?window.MBGurrenGetHitboxRadius(p.hitbox):p.hitbox;
  if(typeof window.MBGurrenHitboxTouchesCircle==="function")return window.MBGurrenHitboxTouchesCircle(p.x,p.y,x,y,r,playerHitbox);
  return Math.hypot(p.x-x,p.y-y)<r+Math.max(4,playerHitbox);
}
function chooseBossDodgeSegment(d,now){
  var x=S.boss.x,dir;
  if(x<=78)dir=1;
  else if(x>=322)dir=-1;
  else dir=Math.random()<.5?-1:1;
  var distance=(42+Math.random()*24)*1.35;
  var target=clamp(x+dir*distance,48,352);
  if(Math.abs(target-x)<10)target=clamp(x-dir*distance,48,352);
  d.fromX=x;d.toX=target;d.fromY=S.boss.y;d.toY=S.boss.y;d.start=now;
}
function isFuriousFlameAttackActive(){
  return !!(S&&S.attack&&(S.attack.type==="thirdFuriousFlameMove"||S.attack.type==="thirdFuriousFlame"));
}
function canBossDodgeNow(){
  if(isFuriousFlameAttackActive())return false;
  if(S.thirdPhaseHybrid){if(!combat()||!S.attack||S.hybridDodge||S.hybridDodgeCharges<=0||S.now<(S.hybridDodgeCooldownUntil||0))return false;return true;}
  if(!combat()||!S.attack||S.dodge||S.now<(S.dodgeCooldownUntil||0))return false;
  return ["grabWarning","grabDelay","grabDash","grabReturn","bite","grabSpin","grabBreath","vortexSlash"].indexOf(S.attack.type)<0;
}
function tryBossDodge(now){
  if(isFuriousFlameAttackActive())return false;
  if(S.thirdPhaseHybrid&&S.hybridDodge&&now<S.hybridDodgeInvulnerableUntil)return true;
  if(!canBossDodgeNow())return false;
  if(Math.random()>=.30)return false;
  if(S.thirdPhaseHybrid){startHybridBossDodge(now);return true;}
  S.dodgeCooldownUntil=now+7000;
  startBossDodge(now);
  return true;
}
function startHybridBossDodge(now){
  var x=S.boss.x,dir=x<=105?1:(x>=295?-1:(Math.random()<.5?-1:1));
  var target=clamp(x+dir*160,48,352);
  if(Math.abs(target-x)<8){dir=-dir;target=clamp(x+dir*160,48,352);}
  S.hybridDodgeCharges=Math.max(0,S.hybridDodgeCharges-1);
  S.hybridDodgeRechargeAt.push(now+17000);
  S.hybridDodgeCooldownUntil=now+1500;
  S.hybridDodgeInvulnerableUntil=now+200;
  S.hybridDodge={start:now,end:now+300,fromX:x,toX:target,fromY:S.boss.y,toY:S.boss.y};
}
function updateHybridBossDodge(now){
  var d=S.hybridDodge;if(!d)return;
  if(now>=d.end){S.boss.x=d.toX;S.boss.y=d.toY;S.hybridDodge=null;S.hybridDodgeInvulnerableUntil=0;S.invulnerable=false;return;}
  var t=clamp((now-d.start)/300,0,1),ease=t*t*(3-2*t);
  S.boss.x=d.fromX+(d.toX-d.fromX)*ease;S.boss.y=d.fromY;
  S.invulnerable=now<S.hybridDodgeInvulnerableUntil;
  S.hybridDodgeTrail.push({x:S.boss.x,y:S.boss.y,life:260});
  if(S.hybridDodgeTrail.length>18)S.hybridDodgeTrail.shift();
}
function drawHybridBossDodgeTrail(){
  if(!S.hybridDodgeTrail)return;
  for(var i=S.hybridDodgeTrail.length-1;i>=0;i--){var q=S.hybridDodgeTrail[i];q.life-=16.7;if(q.life<=0){S.hybridDodgeTrail.splice(i,1);continue;}
    ctx.save();ctx.globalAlpha=clamp(q.life/260,0,1)*.34;ctx.fillStyle="#ff2638";ctx.shadowColor="#ff2638";ctx.shadowBlur=10;ctx.beginPath();ctx.arc(q.x,q.y,THIRD_PHASE_BOSS_SIZE*.36,0,Math.PI*2);ctx.fill();ctx.restore();}
}
function drawHybridBossDodgeCharges(){
  if(!S.thirdPhaseHybrid||!S.artifactEquipped)return;
  var size=THIRD_PHASE_BOSS_SIZE,x=S.boss.x,y=S.boss.y+size*.5+9;
  for(var i=0;i<2;i++){ctx.save();ctx.fillStyle=i<S.hybridDodgeCharges?"#ff394b":"rgba(80,80,90,.32)";ctx.strokeStyle="rgba(255,255,255,.6)";ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x+(i-.5)*9,y,2.7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}
}
function startBossDodge(now){
  var count=1+Math.floor(Math.random()*3);
  S.attack=null;
  S.boss.moveUntil=0;
  S.invulnerable=true;
  S.dodge={count:count,step:0,fromX:S.boss.x,toX:S.boss.x,fromY:S.boss.y,toY:S.boss.y,start:now};
  chooseBossDodgeSegment(S.dodge,now);
  S.nextAttackAt=now+count*600+ATTACK_PAUSE;
}
function updateBossDodge(now){
  var d=S.dodge;if(!d)return;
  while(d&&now>=d.start+600){
    S.boss.x=d.toX;S.boss.y=d.toY;d.step++;
    if(d.step>=d.count){
      S.dodge=null;S.invulnerable=false;S.boss.moveUntil=0;
      S.nextAttackAt=now+ATTACK_PAUSE;
      return;
    }
    chooseBossDodgeSegment(d,d.start+600);
  }
  var t=clamp((now-d.start)/600,0,1),e=t*t*(3-2*t);
  S.boss.x=d.fromX+(d.toX-d.fromX)*e;
  S.boss.y=d.fromY+(d.toY-d.fromY)*e;
  S.dodgeTrails.push({x:S.boss.x,y:S.boss.y,life:520});
  if(S.dodgeTrails.length>42)S.dodgeTrails.shift();
}
function updateDodgeTrails(dt){
  for(var i=S.dodgeTrails.length-1;i>=0;i--){
    S.dodgeTrails[i].life-=dt*1000;
    if(S.dodgeTrails[i].life<=0)S.dodgeTrails.splice(i,1);
  }
}
function drawDodgeTrails(){
  var a=S.dodgeTrails;if(!a||a.length<2)return;
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
  for(var i=1;i<a.length;i++){
    var alpha=Math.max(0,Math.min(a[i-1].life,a[i].life)/520);
    if(alpha<=0)continue;
    ctx.globalAlpha=alpha*.95;ctx.strokeStyle="#0061FF";ctx.shadowColor="#168cff";
    ctx.shadowBlur=24;ctx.lineWidth=5+12*alpha;
    ctx.beginPath();ctx.moveTo(a[i-1].x,a[i-1].y);ctx.lineTo(a[i].x,a[i].y);ctx.stroke();
    ctx.globalAlpha=alpha*.9;ctx.strokeStyle="#c9efff";ctx.shadowColor="#8bd5ff";
    ctx.shadowBlur=8;ctx.lineWidth=1.5+3*alpha;
    ctx.beginPath();ctx.moveTo(a[i-1].x,a[i-1].y);ctx.lineTo(a[i].x,a[i].y);ctx.stroke();
  }
  ctx.restore();
}

function resolveBeastWillMark(a,mark,now){
  mark.struck=true;mark.lightningAt=now;
  var lightningParried=!!(S.artifactEquipped&&tryArtifactParry(mark.x,mark.y,mark,"lightning",now));
  var lightningTouchesPlayer=Math.hypot(player().x-mark.x,player().y-mark.y)<=mark.radius+Math.max(4,typeof window.MBGurrenGetHitboxRadius==="function"?window.MBGurrenGetHitboxRadius(player().hitbox):player().hitbox);
  if(lightningParried){
    S.superParrySlashBoostUntil=now+5000;
    player().vx+=(Math.random()<.5?-1:1)*8;player().vy*=.35;
  }else if(lightningTouchesPlayer){
    damagePlayer(player().maxHp*(mark.damage||.03),false,true,mark);
    S.stunUntil=Math.max(S.stunUntil||0,now+200);
    player().vx+=(Math.random()<.5?-1:1)*8;player().vy*=.35;
  }
  var fireChance=S.thirdPhaseHybrid?.37:(S.artifactEquipped?.50:1);
  if(Math.random()<fireChance){mark.fireAt=now+300;mark.fireDuration=(2+Math.floor(Math.random()*4))*1000;}
  else{mark.fireAt=0;mark.fireDuration=0;}
  var bolt={x:mark.x,y:mark.y,at:now,seed:Math.random()};
  if(S.thirdPhaseHybrid){if(!Array.isArray(a.lightnings))a.lightnings=[];a.lightnings.push(bolt);}
  else a.lightning=bolt;
  a.lastLightningAt=now;
}
function updateAttack(now,dt) {
  var a=S.attack;if(!a)return;
  if(a.type==="thirdFuriousFlameMove"){
    var moveProgress=clamp((now-a.start)/375,0,1),moveEase=moveProgress*moveProgress*(3-2*moveProgress);
    S.boss.x=a.fromX+(a.targetX-a.fromX)*moveEase;S.boss.y=a.fromY+(a.targetY-a.fromY)*moveEase;
    if(now>=a.end){
      S.boss.x=a.targetX;S.boss.y=a.targetY;
      var mouthOffset=THIRD_PHASE_BOSS_SIZE*.32,mouth={x:S.boss.x,y:S.boss.y+mouthOffset};
      a.type="thirdFuriousFlame";a.start=now;a.end=now+4000;
      a.startAngle=Math.atan2(500-mouth.y,400-mouth.x);a.beamAngle=a.startAngle;a.nextDamageAt=now+700;a.nextFireAt=now+700;
      S.boss.angle=a.beamAngle-Math.PI/2;S.boss.shakeUntil=a.end;
      if(sounds.transitionFlame)sounds.transitionFlame.loop=true;
      restartGif("furiousFlame");play("transitionFlame",true);
    }
    return;
  }
  if(a.type==="thirdFuriousFlame"){
    var flameProgress=clamp((now-a.start)/4000,0,1);
    a.beamAngle=a.startAngle+flameProgress*Math.PI*.75;S.boss.angle=a.beamAngle-Math.PI/2;S.boss.shakeUntil=a.end;
    var flameGeometry=getFuriousFlameGeometry(a),p=player();
    var flamePlayerHitbox=typeof window.MBGurrenGetHitboxRadius==="function"?window.MBGurrenGetHitboxRadius(p.hitbox):p.hitbox;
    if(now>=a.nextDamageAt){
      if(pointSegmentDistance(p.x,p.y,flameGeometry.origin.x,flameGeometry.origin.y,flameGeometry.end.x,flameGeometry.end.y)<=flameGeometry.crossWidth*.5+Math.max(4,flamePlayerHitbox)){
        damagePlayer(p.maxHp*.04,false,true,a);S.stunUntil=Math.max(S.stunUntil,now+300);S.furiousFlameSlowUntil=now+3000;
      }
      a.nextDamageAt=now+700;
    }
    if(now>=a.nextFireAt){
      if(Math.random()<.30){
        var fireRadius=35; // Такой же размер, как у огня после молнии Воли зверя.
        var fireX=clamp(flameGeometry.end.x,fireRadius,400-fireRadius),fireY=clamp(flameGeometry.end.y,32+fireRadius,500-fireRadius);
        var fireDuration=(2+Math.floor(Math.random()*4))*1000;
        S.beastFires.push({x:fireX,y:fireY,radius:fireRadius,spawnAt:now,endAt:now+fireDuration,spawned:false,nextDamageAt:now,damageRate:.01});
      }
      a.nextFireAt=now+700;
    }
    if(now>=a.end){
      stop("transitionFlame");if(sounds.transitionFlame)sounds.transitionFlame.loop=false;
      hideGif("furiousFlame");S.boss.shakeUntil=now;S.cooldowns.furiousFlame=now+8000;S.attack=null;S.nextAttackAt=now+450;
    }
    return;
  }
  if(a.type==="thirdVortexWindup"||a.type==="thirdWhirlWindup"||a.type==="thirdSectionWindup") {
    var maceElapsed=Math.max(0,now-a.start),maceTurn=clamp(maceElapsed/500,0,1),maceReturn=clamp((now-a.releaseAt)/300,0,1);
    S.clubAngleOffset=-Math.PI/2*(maceElapsed<500?(maceTurn*maceTurn*(3-2*maceTurn)):(1-maceReturn*maceReturn*(3-2*maceReturn)));
    if(now>=a.releaseAt&&!a.launched){
      a.launched=true;var aimX=player().x-S.boss.x,aimY=player().y-S.boss.y,aimLen=Math.hypot(aimX,aimY)||1;
      var maceOrigin=getThirdPhaseClubOrigin();
      if(a.type==="thirdVortexWindup"){
        var vortexSpeed=92;
        S.vortexHazards.push({x:maceOrigin.x,y:maceOrigin.y,vx:aimX/aimLen*vortexSpeed,vy:aimY/aimLen*vortexSpeed,speed:vortexSpeed,angle:0,end:now+4000,nextDamageAt:now+1000,seeking:true,latched:false,hitRadius:VORTEX_HIT_RADIUS,pullRadius:VORTEX_PULL_RADIUS,pulledSlashes:[]});
        S.cooldowns.thirdVortex=now+9000;
      }else if(a.type==="thirdWhirlWindup"){
        var whirlSpeed=240.5,whirlSize=VORTEX_RENDER_SIZE*1.5*.6;
        S.attacks.push({x:maceOrigin.x,y:maceOrigin.y,vx:aimX/aimLen*whirlSpeed,vy:aimY/aimLen*whirlSpeed,size:whirlSize,hitRadius:whirlSize/2,type:"thirdWhirl",kind:"thirdWhirl",turnRate:.07,rotation:0,_mbGEProjectile:true,_mbGEVelocityScale:1/60,life:0,hit:false});
        S.cooldowns.thirdWhirl=now+4500;play("slash",true);
      }else{
        var sectionSpeed=205,sectionSize=Math.max(28,player().size*8.8);
        var sectionOrigin={x:S.boss.x,y:S.boss.y};
        var sectionAimX=player().x-sectionOrigin.x,sectionAimY=player().y-sectionOrigin.y,sectionAimLen=Math.hypot(sectionAimX,sectionAimY)||1;
        S.attacks.push({x:sectionOrigin.x,y:sectionOrigin.y,vx:sectionAimX/sectionAimLen*sectionSpeed,vy:sectionAimY/sectionAimLen*sectionSpeed,size:sectionSize,hitRadius:36,type:"thirdSection",kind:"thirdSection",rotation:0,trail:[],passedPlayerSlashes:[],_mbGEProjectile:true,_mbGEVelocityScale:1/60,life:0,hit:false});
        S.boss.shakeUntil=now+350;S.shake=Math.max(S.shake||0,5);
        S.cooldowns.thirdSection=now+6000;play("slash",true);
      }
    }
    if(now>=a.returnAt){S.clubAngleOffset=0;S.attack=null;S.nextAttackAt=now+450;}
  } else if(a.type==="vortexSlash") {
    a.vortexAngle+=dt*9;
    if(now<a.approachEnd){
      var approachT=clamp((now-a.start)/Math.max(1,a.approachEnd-a.start),0,1),approachEase=approachT*approachT*(3-2*approachT);
      S.boss.x=a.originX+(a.orbitStartX-a.originX)*approachEase;S.boss.y=a.originY+(a.orbitStartY-a.originY)*approachEase;
      aimBossAt(a.orbitStartX,a.orbitStartY,dt);
    }else{
      var rotationDuration=S.artifactEquipped?4500:5000,elapsed=clamp(now-a.rotateStart,0,rotationDuration),rotationT=elapsed/rotationDuration;
      var orbitAngularSpeed=(Math.PI*3/5)*(S.artifactEquipped?1.4:1);
      a.angle=KAIDO_ORBIT_START_ANGLE+(elapsed/1000)*orbitAngularSpeed;
      var movingCenter=getVortexSlashCenter(rotationT);a.cx=movingCenter.x;a.cy=movingCenter.y;
      setBossOnOrbit(a.angle,dt,1,a.cx,a.cy);
      while(now<a.end&&now>=a.nextSlashAt) {
        var boostedRow=(a.rowIndex%2)===1,rowSpeed=145*(boostedRow?1.5:1),rowSize=boostedRow?(28/1.5):28;
        for(var i=0;i<9;i++)addSlash(a.cx,a.cy,i*40*Math.PI/180,rowSpeed,rowSize,"vortexSlash");
        a.rowIndex++;a.nextSlashAt+=S.artifactEquipped?600:1000;
        startSlashSound(now);
      }
    }
    if(hitCheck(S.boss.x,S.boss.y,bossRadius())){var dx=player().x-S.boss.x,dy=player().y-S.boss.y,len=Math.hypot(dx,dy)||1;player().vx+=dx/len*2;player().vy+=dy/len*2;}
    if(now>=a.end){S.boss.moveUntil=0;S.boss.moveTarget=S.boss.x;if(S.artifactEquipped)S.cooldowns.vortexSlash=now+4000;S.attack=null;S.nextAttackAt=now+ATTACK_PAUSE;}
  } else if(a.type==="beastWill") {
    S.boss.shakeUntil=a.end;
    while(now<a.end&&now>=a.nextWaveAt){
      S.rings.push({x:S.boss.x,y:S.boss.y,r:5,color:"rgba(175,125,255,.65)",speed:190,life:.42,width:3});
      a.nextWaveAt+=1000;
    }
    if(a.strikeCount<a.marks.length&&now>=a.nextStrikeAt){
      if(S.thirdPhaseHybrid){
        var remainingMarks=a.marks.filter(function(m){return !m.struck;});
        var simultaneousCount=Math.min(remainingMarks.length,1+Math.floor(Math.random()*4));
        for(var batchIndex=0;batchIndex<simultaneousCount;batchIndex++){
          var pickedIndex=Math.floor(Math.random()*remainingMarks.length);
          var pickedMark=remainingMarks.splice(pickedIndex,1)[0];
          resolveBeastWillMark(a,pickedMark,now);a.strikeCount++;
        }
        if(simultaneousCount>0){a.nextStrikeAt=now+250;play("beastLightning",true);}
      }else{
        var available=[],trajectoryMarks=[];
        for(var mi=0;mi<a.marks.length;mi++)if(!a.marks[mi].struck){
          if(a.marks[mi].trajectory)trajectoryMarks.push(a.marks[mi]);
          else available.push(a.marks[mi]);
        }
        var mark=null;
        if(available.length)mark=available[Math.floor(Math.random()*available.length)];
        else if(trajectoryMarks.length)mark=trajectoryMarks[0];
        if(mark){resolveBeastWillMark(a,mark,now);a.strikeCount++;a.nextStrikeAt=now+250;play("beastLightning",true);}
      }
    }
    for(var fi=0;fi<a.marks.length;fi++){
      var fm=a.marks[fi];
      if(fm.fireAt&&now>=fm.fireAt&&!fm.fireSpawned){
        fm.fireSpawned=true;
        S.beastFires.push({x:fm.x,y:fm.y,radius:fm.radius,spawnAt:fm.fireAt,endAt:fm.fireAt+fm.fireDuration,spawned:false,nextDamageAt:fm.fireAt});
      }
    }
    if(a.strikeCount>=a.marks.length&&now>=(a.lastLightningAt||0)+320){S.attack=null;S.nextAttackAt=now+(S.thirdPhaseHybrid?1000:ATTACK_PAUSE);}
  } else if(a.type==="roar") {
    S.boss.shakeUntil=a.end;
    aimBossAt(player().x,player().y,dt);
    if(now<a.end&&now>=a.nextShot){
      var slashCount=Math.random()<.5?3:4;
      var spread=(slashCount===4?10:[15,30][Math.floor(Math.random()*2)])*Math.PI/180;
      var rowSpeed=[185,240.5,277.5][Math.floor(Math.random()*3)];
      var centerAngle=Math.atan2(player().y-S.boss.y,player().x-S.boss.x);
      for(var j=0;j<slashCount;j++)addSlash(S.boss.x,S.boss.y,centerAngle+(j-(slashCount-1)/2)*spread,rowSpeed,21,"roar");
      a.nextShot+=S.thirdPhaseHybrid?600:(S.artifactEquipped?700:1000);startSlashSound(now);
    }
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+(S.thirdPhaseHybrid?800:ATTACK_PAUSE);}
  } else if(a.type==="rumble") {
    S.boss.shakeUntil=a.end;
    if(now<a.moveEnd){var moveT=clamp((now-a.start)/300,0,1);S.boss.x=a.fromX+(a.toX-a.fromX)*moveT;S.boss.y=a.fromY+(a.toY-a.fromY)*moveT;}
    else if(!a.roarStarted){S.boss.x=a.toX;S.boss.y=a.toY;a.roarStarted=true;play("rumble",true);}
    while(a.waveIndex<3&&now>=a.roarStart+a.waveIndex*1000){
      a.waves.push({x:S.boss.x,y:S.boss.y,r:0,previous:0,hit:false,index:a.waveIndex});
      a.waveIndex++;
    }
    for(var ri=a.waves.length-1;ri>=0;ri--){
      var wave=a.waves[ri],distance=Math.hypot(player().x-wave.x,player().y-wave.y);
      wave.previous=wave.r;wave.r=Math.min(RUMBLE_MAX_RADIUS,wave.r+550*dt);
      // Толщина активной полосы кольца равна 30% ширины поля.
      var halfHitbox=RUMBLE_HIT_RADIUS;
      if(!wave.hit&&distance>=Math.max(0,wave.previous-halfHitbox)&&distance<=wave.r+halfHitbox){
        wave.hit=true;
        damagePlayer(player().maxHp*.05,false,true);
        S.stunUntil=now+3000;
        if(wave.index>=1){
          player().x=clamp(player().x,18,382);player().y=438;
          player().vx=0;player().vy=0;
          touchPoint=null;
        }
      }
      if(wave.r>=RUMBLE_MAX_RADIUS&&distance>wave.r+halfHitbox)a.waves.splice(ri,1);
    }
    if(now>=a.end){
      // После завершения Рёва ускоряем следующую Волю зверя и повышаем её шанс на 3 секунды.
      var beastWillReadyAt=Number(S.cooldowns.beastWill)||now;
      S.cooldowns.beastWill=Math.max(now,beastWillReadyAt-3000);
      S.beastWillChanceBoostUntil=now+3000;
      S.beastWillChanceBoostMultiplier=S.artifactEquipped?3:5;
      S.attack=null;S.nextAttackAt=now+(S.thirdPhaseHybrid?0:ATTACK_PAUSE);
    }
  } else if(a.type==="breath") {
    if(now>=a.end){S.attack=null;S.nextAttackAt=now+ATTACK_PAUSE;}
    var line=breathLine(a),length=line.ey-S.boss.y,beamX=line.ex;
    aimBossAt(line.ex,line.ey,dt);
    var beamStartY=line.y;var beamT=clamp((player().y-beamStartY)/Math.max(1,line.ey-line.y),0,1);var beamXAt=line.x+(beamX-line.x)*beamT;
    if(!a.hit&&Math.abs(player().x-beamXAt)<22&&player().y>beamStartY&&player().y<S.boss.y+length&&now<a.end){
      a.hit=true;damagePlayer(player().maxHp*.10,false);S.stunUntil=now+2000;
      player().x=beamX;player().y=Math.min(480,S.boss.y+length-10);
    }
  } else if(a.type==="vortex") {
    if(now<a.approachEnd){
      var vortexApproachT=clamp((now-a.start)/Math.max(1,a.approachEnd-a.start),0,1),vortexApproachEase=vortexApproachT*vortexApproachT*(3-2*vortexApproachT);
      var orbitStartX=a.cx+Math.cos(KAIDO_ORBIT_START_ANGLE)*KAIDO_ORBIT_RADIUS,orbitStartY=a.cy+Math.sin(KAIDO_ORBIT_START_ANGLE)*KAIDO_ORBIT_RADIUS;
      S.boss.x=a.originX+(orbitStartX-a.originX)*vortexApproachEase;S.boss.y=a.originY+(orbitStartY-a.originY)*vortexApproachEase;
      aimBossAt(orbitStartX,orbitStartY,dt);
    }else if(now<a.spinEnd){var vortexSpinT=(now-a.spinStart)/1000;setBossOnOrbit(KAIDO_ORBIT_START_ANGLE+vortexSpinT*Math.PI*3,dt);}
    else if(!a.launched){a.launched=true;var launchDx=player().x-a.cx,launchDy=player().y-a.cy,launchLen=Math.hypot(launchDx,launchDy)||1;S.vortexHazards.push({x:a.cx,y:a.cy,vx:launchDx/launchLen*VORTEX_SPEED,vy:launchDy/launchLen*VORTEX_SPEED,angle:0,end:now+5000,nextDamageAt:0,seeking:true,latched:false,hitRadius:VORTEX_HIT_RADIUS,pullRadius:VORTEX_PULL_RADIUS,pulledSlashes:[]});var roarReadyAt=Number(S.cooldowns.roar)||now;S.cooldowns.roar=Math.max(now,roarReadyAt-2000);S.roarBoostUntil=now+3000;S.attack=null;S.nextAttackAt=now+VORTEX_PAUSE;}
  } else if(a.type==="grabWarning") {
    if(now<a.end)aimGrabLine(a);
    else {a.type="grabDelay";a.start=now;a.end=now+GRAB_DELAY;}
    turnBossTo(Math.atan2(a.dy,a.dx)-Math.PI/2,dt);
  } else if(a.type==="grabDelay") {
    turnBossTo(Math.atan2(a.dy,a.dx)-Math.PI/2,dt);
    if(now>=a.end){a.type="grabDash";a.start=now;a.end=now+GRAB_DASH_MS;}
  } else if(a.type==="grabDash") {
    turnBossTo(Math.atan2(a.dy,a.dx)-Math.PI/2,dt);
    var traveled=Math.min(a.range,GRAB_SPEED*Math.max(0,now-a.start)/1000);
    S.boss.x=a.ox+a.dx*traveled;S.boss.y=a.oy+a.dy*traveled;
    if(Math.hypot(player().x-S.boss.x,player().y-S.boss.y)<bossRadius()){
      S.successfulGrab=true;S.boss.x=200;S.boss.y=125;S.boss.moveUntil=0;S.stunUntil=now+6000;
      if(!S.artifactEquipped){var beastWillReadyAt=Number(S.cooldowns.beastWill)||now;S.cooldowns.beastWill=Math.max(now,beastWillReadyAt-1000);S.beastWillChanceBoostMultiplier=3;S.beastWillChanceBoostUntil=now+3000;}
      S.biteAt=now;restartGif("bite");S.phase="bite";a.type="bite";a.end=now+1200;
      player().x=S.boss.x;player().y=S.boss.y;
    } else if(now>=a.end){a.type="grabReturn";a.start=now;a.end=now+300;a.returnFromX=S.boss.x;a.returnFromY=S.boss.y;}
  } else if(a.type==="grabReturn") {
    var returnT=clamp((now-a.start)/Math.max(1,a.end-a.start),0,1),returnEase=returnT*returnT*(3-2*returnT);
    S.boss.x=a.returnFromX+(a.ox-a.returnFromX)*returnEase;
    S.boss.y=a.returnFromY+(a.oy-a.returnFromY)*returnEase;
    if(now>=a.end){S.boss.x=a.ox;S.boss.y=a.oy;S.boss.moveUntil=0;S.attack=null;S.nextAttackAt=now+ATTACK_PAUSE;}
  } else if(a.type==="bite") {
    if(now>=a.end){S.phase="grabSpin";a.type="grabSpin";a.start=now;a.end=now+3000;S.boss.x=KAIDO_ORBIT_CENTER_X;S.boss.y=KAIDO_ORBIT_CENTER_Y-KAIDO_ORBIT_RADIUS;}
  } else if(a.type==="grabSpin") {
    var spinElapsed=(now-a.start)/1000,grabOrbitAngle=KAIDO_ORBIT_START_ANGLE+spinElapsed*Math.PI*3;
    var orbitReturnT=clamp((spinElapsed-2.65)/.35,0,1),orbitReturnEase=orbitReturnT*orbitReturnT*(3-2*orbitReturnT);
    setBossOnOrbit(grabOrbitAngle,dt,1-orbitReturnEase);
    if(now>=a.end){S.boss.x=KAIDO_ORBIT_CENTER_X;S.boss.y=KAIDO_ORBIT_CENTER_Y;S.boss.angle=0;S.phase="grabBreath";a.type="grabBreath";a.start=now;a.end=now+1600;player().x=200;player().y=420;play("boom",true);}
  } else if(a.type==="grabBreath") {
    aimBossAt(200,breathLine(a).ey,dt);
    if(now>=a.end){
      if(!a.hit&&player().y>190){a.hit=true;damagePlayer(player().maxHp*.20,false,true);}
      if(S.artifactEquipped){S.cooldowns.beastWill=now;S.beastWillChanceBoostUntil=now+3000;S.beastWillChanceBoostMultiplier=4;S.forceBeastWill=true;}
      S.attack=null;if(S.phase!=="lost")S.phase="combat";S.nextAttackAt=now+ATTACK_PAUSE;
    }
  }
}
function updateBeastFires(now){
  for(var i=S.beastFires.length-1;i>=0;i--){
    var f=S.beastFires[i];
    if(now>=f.spawnAt&&!f.spawned)f.spawned=true;
    if(f.spawned&&now<f.endAt&&now>=f.nextDamageAt&&hitCheck(f.x,f.y,f.radius)){
      damagePlayer(player().maxHp*(Number(f.damageRate)||.005),false,true,f);f.nextDamageAt=now+1000;
    }
    if(now>=f.endAt)S.beastFires.splice(i,1);
  }
}
function updateVortexHazards(now,dt){
  if(now>=S.vortexSlowUntil){S.vortexSlowUntil=0;S.vortexSlowMultiplier=1;}
  for(var i=S.vortexHazards.length-1;i>=0;i--){
    var v=S.vortexHazards[i],p=player();
    v.angle+=dt*15;
    if(v.latched){
      v.x=p.x;v.y=p.y;
    }else{
      var dx=p.x-v.x,dy=p.y-v.y,dist=Math.hypot(dx,dy)||1;
      if(v.seeking){
        var currentAngle=Math.atan2(v.vy,v.vx),desiredAngle=Math.atan2(dy,dx);
        var delta=Math.atan2(Math.sin(desiredAngle-currentAngle),Math.cos(desiredAngle-currentAngle));
        var turn=clamp(delta,-VORTEX_TURN_RATE*dt,VORTEX_TURN_RATE*dt);
        currentAngle+=turn;
        var activeVortexSpeed=v.speed||VORTEX_SPEED;
        v.vx=Math.cos(currentAngle)*activeVortexSpeed;v.vy=Math.sin(currentAngle)*activeVortexSpeed;
        if(!v.noPull&&v.vx*dx+v.vy*dy<=0)v.seeking=false;
      }
      v.x+=v.vx*dt;v.y+=v.vy*dt;
    }
    var pullDx=v.x-p.x,pullDy=v.y-p.y,pullDistance=Math.hypot(pullDx,pullDy)||1;
    if(v.noPull){
      var noPullDistance=Math.hypot(p.x-v.x,p.y-v.y);
      if(noPullDistance<=v.hitRadius+Math.max(4,p.hitbox)){
        S.vortexSlowUntil=now+120;S.vortexSlowMultiplier=Math.min(S.vortexSlowMultiplier,.6);
        if(now>=v.nextDamageAt){damagePlayer(p.maxHp*.03,false,false,v);v.nextDamageAt=now+1000;}
      }else if(noPullDistance<=v.outerRadius){S.vortexSlowUntil=now+120;S.vortexSlowMultiplier=Math.min(S.vortexSlowMultiplier,.82);}
      if(S.artifactEquipped&&tryArtifactParry(v.x,v.y,v,"vortex",now)){S.cooldowns.thirdVortex=now+5000;S.vortexHazards.splice(i,1);continue;}
      if(now>=v.end||v.x<-100||v.x>500||v.y<-100||v.y>600){S.cooldowns.thirdVortex=now+5000;S.vortexHazards.splice(i,1);}
      continue;
    }
    var pullFactor=clamp(1-pullDistance/VORTEX_PULL_RADIUS,0,1);
    if(pullFactor>0){S.vortexSlowUntil=now+120;S.vortexSlowMultiplier=Math.min(S.vortexSlowMultiplier,.6);}
    if(pullFactor>0&&!v.latched){
      // Игрока тянет слабо, только внутри отдельной зоны стяга.
      p.x+=pullDx/pullDistance*VORTEX_PLAYER_PULL_FORCE*pullFactor*dt;
      p.y+=pullDy/pullDistance*VORTEX_PLAYER_PULL_FORCE*pullFactor*dt;
    }
    if(S.artifactEquipped&&tryArtifactParry(v.x,v.y,v,"vortex",now)){S.vortexHazards.splice(i,1);continue;}
    if(!v.latched&&hitCheck(v.x,v.y,v.hitRadius||VORTEX_HIT_RADIUS)){
      // Контакт с малым уроном-хитбоксом означает, что вихрь не удалось облететь.
      v.latched=true;v.seeking=false;v.offsetX=0;v.offsetY=0;v.x=p.x;v.y=p.y;
    }
    if(v.latched){
      v.x=p.x+(v.offsetX||0);v.y=p.y+(v.offsetY||0);
      if(!v.nextDamageAt||now>=v.nextDamageAt){
        damagePlayer(p.maxHp*.03,false);
        v.nextDamageAt=now+1000;S.vortexSlowUntil=now+120;S.vortexSlowMultiplier=Math.min(S.vortexSlowMultiplier,.6);
      }
    }
    if(now>=v.end||v.x<-100||v.x>500||v.y<-100||v.y>600)S.vortexHazards.splice(i,1);
  }
}
function updateProjectiles(now,dt) {
  for(var i=S.attacks.length-1;i>=0;i--){
    var a=S.attacks[i];
    if((a.kind==="thirdWhirl"||a.kind==="thirdSection")&&a.turnRate){var whirlDesired=Math.atan2(player().y-a.y,player().x-a.x),whirlAngle=Math.atan2(a.vy,a.vx),whirlDelta=Math.atan2(Math.sin(whirlDesired-whirlAngle),Math.cos(whirlDesired-whirlAngle));whirlAngle+=clamp(whirlDelta,-a.turnRate*dt,a.turnRate*dt);var whirlSpeed=Math.hypot(a.vx,a.vy)||240.5;a.vx=Math.cos(whirlAngle)*whirlSpeed;a.vy=Math.sin(whirlAngle)*whirlSpeed;a.rotation=(a.rotation||0)-dt*13.5;}
    if(a.kind==="thirdSection"){if(!a.trail)a.trail=[];a.trail.push({x:a.x,y:a.y});if(a.trail.length>11)a.trail.shift();}
    a.x+=(Number(a.vx)||0)*dt;a.y+=(Number(a.vy)||0)*dt;a.life+=dt;
    if(a.kind==="thirdSection"&&S.artifactSlashes.length){var sectionDestroyed=false;for(var ps=S.artifactSlashes.length-1;ps>=0;ps--){var playerSlash=S.artifactSlashes[ps],passed=a.passedPlayerSlashes||(a.passedPlayerSlashes=[]);if(passed.indexOf(playerSlash)>=0)continue;var slashReach=(playerSlash.radius||playerSlash.size*.5)+a.hitRadius;if(Math.hypot(playerSlash.x-a.x,playerSlash.y-a.y)>slashReach)continue;if(playerSlash.type===3){S.attacks.splice(i,1);sectionDestroyed=true;break;}if(Math.random()<.75){S.artifactSlashes.splice(ps,1);}else passed.push(playerSlash);}if(sectionDestroyed)continue;}
    if(S.artifactEquipped&&!a.parried&&tryArtifactParry(a.x,a.y,a,"slash",now)){var reflectedSpeed=Math.max(260,Math.hypot(a.vx,a.vy)),reflectedSide=Math.random()<.5?-1:1;a.vx=reflectedSide*reflectedSpeed*Math.SQRT1_2;a.vy=-reflectedSpeed*Math.SQRT1_2;a.parried=true;a.hit=false;continue;}
    if(hitCheck(a.x,a.y,a.hitRadius||a.size*.5)&&!a.hit&&!a.parried){
      a.hit=true;var slashDamageRate=a.kind==="roar"?(S.thirdPhaseHybrid?.01:.007):(a.kind==="vortexSlash"?(S.artifactEquipped?.015:.005):(a.kind==="thirdWhirl"?.07:(a.kind==="thirdSection"?.08:.005)));var projectileHit=damagePlayer(player().maxHp*slashDamageRate,true,false,a);
      if(projectileHit&&a.kind==="thirdWhirl"){var moveX=S.playerMoveX||0,moveY=S.playerMoveY||0,moveLen=Math.hypot(moveX,moveY);if(moveLen<.05){moveX=player().vx||0;moveY=player().vy||0;moveLen=Math.hypot(moveX,moveY);}if(moveLen<.05){moveX=-a.vx;moveY=-a.vy;moveLen=Math.hypot(moveX,moveY)||1;}S.knockbackVX=-(moveX/moveLen)*260;S.knockbackVY=-(moveY/moveLen)*260;S.knockbackUntil=now+400;S.stunUntil=Math.max(S.stunUntil,now+400);}
    }
    if(a.hit||a.life>12||a.x<-30||a.x>430||a.y<-30||a.y>530)S.attacks.splice(i,1);
  }
}
function movePlayer(dt) {
  var p=player(),mx=0,my=0,j=window._joystick,kx=0,ky=0;
  if(typeof keys!=="undefined"){kx=(keys.d||keys.right?1:0)-(keys.a||keys.left?1:0);ky=(keys.s||keys.down?1:0)-(keys.w||keys.up?1:0);}
  if(j&&j.enabled&&j.active){mx=Number(j.vectorX)||0;my=Number(j.vectorY)||0;if(S.artifactEquipped)touchPoint=null;}
  else if(touchPoint){
    // После артефакта управление пальцем остаётся таким же, как до него.
    // Клавиатура отменяет оставшуюся цель обычного клика мышью.
    if(S.artifactEquipped&&touchId===null&&(kx||ky||(j&&j.enabled))){touchPoint=null;}
    else{
      var targetDx=touchPoint.x-p.x,targetDy=touchPoint.y-p.y;
      if(S.artifactEquipped&&touchId===null&&Math.hypot(targetDx,targetDy)<=1){touchPoint=null;}
      else{mx=targetDx/15;my=targetDy/15;}
    }
  }
  mx+=kx;my+=ky;
  if(typeof _superState!=="undefined"&&_superState.invertControls){mx=-mx;my=-my;}
  var len=Math.max(1,Math.hypot(mx,my)),slow=S.now<S.vortexSlowUntil?(S.vortexSlowMultiplier||.6):1;
  if(S.now<S.furiousFlameSlowUntil)slow=Math.min(slow,.7);
  S.playerMoveX=mx/len;S.playerMoveY=my/len;
  // Ограничиваем и быстро гасим именно внешние импульсы, не скорость управления.
  if(S.artifactEquipped){
    var impulse=Math.hypot(p.vx,p.vy),maxImpulse=2;
    if(impulse>maxImpulse){p.vx*=maxImpulse/impulse;p.vy*=maxImpulse/impulse;}
  }
  p.x+=mx/len*p.speed*60*dt*slow+p.vx*60*dt;p.y+=my/len*p.speed*60*dt*slow+p.vy*60*dt;
  var inertiaDamping=S.artifactEquipped?.15:.92;
  p.vx*=Math.pow(inertiaDamping,60*dt);p.vy*=Math.pow(inertiaDamping,60*dt);
  if(S.artifactEquipped){if(Math.abs(p.vx)<.02)p.vx=0;if(Math.abs(p.vy)<.02)p.vy=0;}
  clampPlayer();
}
function drawPlayer(forceTuskEscape) {
  var p=player();
  if(typeof window.MBJohnnyHorseIsMounted==="function"&&window.MBJohnnyHorseIsMounted())return;
  if(typeof window.MBJohnnyTuskEscapeNeedsForeground==="function"&&
    window.MBJohnnyTuskEscapeNeedsForeground("kaido")&&forceTuskEscape!==true)return;
  if(p.invulnUntil>S.now&&Math.floor((p.invulnUntil-S.now)/65)%2===0&&S.artifactOdenUntil<=S.now&&
    !(typeof window.MBJohnnyTuskEscapeNeedsForeground==="function"&&window.MBJohnnyTuskEscapeNeedsForeground("kaido")))return;
  var tuskDrawX=p.x,tuskDrawY=p.y;
  if(typeof window.MBJohnnyTuskEscapeGetVisiblePlayerPosition==="function"){
    var tuskDrawPosition=window.MBJohnnyTuskEscapeGetVisiblePlayerPosition("kaido",p.x,p.y,p.size);
    if(tuskDrawPosition){tuskDrawX=tuskDrawPosition.x;tuskDrawY=tuskDrawPosition.y;}
  }
  ctx.save();ctx.translate(tuskDrawX,tuskDrawY);drawArtifactSwords(p);
  if(typeof _superState!=="undefined"&&_superState.gurrenTransformed){
    var scale=typeof window.MBGurrenGetTransformScale==="function"?window.MBGurrenGetTransformScale():1.5;
    var level=typeof window.MBGurrenGetActiveLevel==="function"?window.MBGurrenGetActiveLevel():1;
    if(level===2&&typeof window.MBDrawGurrenForm2Model==="function"){window.MBDrawGurrenForm2Model(ctx,0,0,p.size,scale,0);drawArtifactOden(p);ctx.restore();return;}
    if(level===1&&typeof window.MBDrawGurrenForm1Model==="function"&&window.MBDrawGurrenForm1Model(ctx,0,0,p.size,scale,0)){drawArtifactOden(p);ctx.restore();return;}
  }
  var name=typeof getSecretHeartMainCardName==="function"?getSecretHeartMainCardName():"";
  if(!(typeof drawSecretHeartTexture==="function"&&drawSecretHeartTexture(ctx,0,0,p.size,name,{rotation:0,damaged:p.invulnUntil>S.now}))){
    ctx.scale(p.size/14,p.size/14);
    var grad=ctx.createRadialGradient(-3,-4,1,0,0,13);grad.addColorStop(0,"#ff9b9b");grad.addColorStop(1,"#a90020");
    ctx.fillStyle=grad;ctx.shadowColor="#ff334f";ctx.shadowBlur=10;
    ctx.beginPath();ctx.moveTo(0,9);ctx.bezierCurveTo(-3,6,-13,-1,-11,-8);ctx.bezierCurveTo(-9,-16,-2,-14,0,-7);ctx.bezierCurveTo(3,-15,11,-14,12,-7);ctx.bezierCurveTo(14,0,4,7,0,9);ctx.fill();
  }
  if(typeof window.MBDrawGurrenHeadDrill==="function")window.MBDrawGurrenHeadDrill(ctx,0,0,1);
  drawArtifactOden(p);
  ctx.restore();
}
function formatHP(value){return String(Math.ceil(value)).replace(/\B(?=(\d{3})+(?!\d))/g," ");}
function bar(x,y,w,h,value,max,color,label){
  ctx.save();ctx.fillStyle="#261515";ctx.fillRect(x,y,w,h);ctx.fillStyle=color;
  ctx.fillRect(x,y,w*clamp(value/Math.max(1,max),0,1),h);
  ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);
  text(label+"  "+formatHP(value)+" / "+formatHP(max),x+w/2,y+h-3,10,"#fff");ctx.restore();
}
function drawBar() {var shownHp=Number.isFinite(S.thirdPhaseVisualHpOverride)?S.thirdPhaseVisualHpOverride:S.hp;bar(20,8,360,14,shownHp,S.maxHp,"#e1a33a","КАЙДО");}
function drawPlayerBar(){var p=player();var horseMounted=typeof window.MBJohnnyHorseIsMounted==="function"&&window.MBJohnnyHorseIsMounted();if(horseMounted){bar(20,480,174,12,p.hp,p.maxHp,"#27bc67","HP");if(typeof window.MBDrawJohnnyHorseHud==="function")window.MBDrawJohnnyHorseHud(ctx,206,476,174,16,4);}else bar(20,480,360,12,p.hp,p.maxHp,"#27bc67","HP");}
// Базовая автоатака как у остальных уникальных боссов. Без новых атак самого Кайдо.
function shootPlayer(now,dt){
  if(S.artifactStage)return;
  var p=player();
  if(S.autoAttackUnlocked&&combat()&&!freezePlayer()&&now>=S.stunUntil&&now>=S.nextShotAt){
    S.nextShotAt=now+240;
    var dmg=Math.max(1,Math.floor((Number(window.playerFinalDamage)||20)/4));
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
    if(dmg>0)S.bullets.push({x:p.x,y:p.y-10,vx:0,vy:-480,damage:dmg,life:0});
  }
  for(var i=S.bullets.length-1;i>=0;i--){
    var b=S.bullets[i],oldY=b.y;
    if(typeof window.MBJohnnyTuskGuideProjectile==="function")window.MBJohnnyTuskGuideProjectile(b,dt);
    b.x+=(Number(b.vx)||0)*dt;b.y+=(Number(b.vy)||-480)*dt;b.life+=dt;
    if(combat()&&Math.abs(b.x-S.boss.x)<=bossRadius()&&oldY>=S.boss.y-bossRadius()&&b.y<=S.boss.y+bossRadius()){
      if(!tryBossDodge(now)&&!(S.thirdPhaseHybrid&&now<S.hybridDodgeInvulnerableUntil))setPhaseHp(S.hp-b.damage);
      S.bullets.splice(i,1);
    }else if(b.y<0||b.life>2)S.bullets.splice(i,1);
  }
}
function drawOwnEffects(dt){
  var i,q;
  for(i=S.bullets.length-1;i>=0;i--){q=S.bullets[i];ctx.fillStyle="#ffeaa1";ctx.fillRect(q.x-2,q.y-7,4,12);}
  for(i=S.particles.length-1;i>=0;i--){q=S.particles[i];q.life-=dt*60;if(q.life<=0){S.particles.splice(i,1);continue;}q.x+=(Number(q.vx)||0)*dt*60;q.y+=(Number(q.vy)||0)*dt*60;ctx.fillStyle=q.color||"#fff";ctx.fillRect(q.x,q.y,q.size||3,q.size||3);}
  for(i=S.texts.length-1;i>=0;i--){q=S.texts[i];q.life-=dt;if(q.life<=0){S.texts.splice(i,1);continue;}q.y-=35*dt;text(q.text,q.x,q.y,12,q.color);}
  for(i=S.rings.length-1;i>=0;i--){q=S.rings[i];q.life-=dt;q.r+=q.speed*dt;if(q.life<=0){S.rings.splice(i,1);continue;}ctx.save();ctx.strokeStyle=q.color;ctx.globalAlpha=Math.min(1,q.life*2);ctx.lineWidth=q.width;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.stroke();ctx.restore();}
  if(S.flash>0){ctx.save();ctx.globalAlpha=Math.min(.25,S.flash/40);ctx.fillStyle=S.flashColor;ctx.fillRect(0,0,400,500);ctx.restore();S.flash=Math.max(0,S.flash-dt*60);}
  drawArtifactSlashes();drawKenTrail();drawArtifactSkillDots();
}

function drawBeastWillEffects(now){
  var a=S.attack;if(!a||a.type!=="beastWill")return;
  a.marks.forEach(function(m){if(!m.struck){ctx.save();ctx.fillStyle="rgba(255,35,48,.28)";ctx.strokeStyle="rgba(255,75,85,.78)";ctx.lineWidth=2;ctx.beginPath();ctx.arc(m.x,m.y,m.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}});
  var activeLightnings=(Array.isArray(a.lightnings)&&a.lightnings.length)?a.lightnings:(a.lightning?[a.lightning]:[]);
  activeLightnings.forEach(function(m){
    if(now-m.at>=260)return;
    var seed=Math.floor(m.seed*100000),points=[],segments=13;
    for(var li=0;li<=segments;li++){
      var t=li/segments;
      var bend=li===0?Math.sin(seed*.013)*10:(li===segments?0:(Math.sin(seed*.013+li*2.21)*19+Math.sin(seed*.003+li*4.7)*7)*(0.35+0.65*t));
      points.push({x:m.x+bend,y:m.y*t});
    }
    function boltPath(path){ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(var pi=1;pi<path.length;pi++)ctx.lineTo(path[pi].x,path[pi].y);}
    ctx.save();ctx.globalAlpha=clamp(1-(now-m.at)/260,0,1);ctx.lineCap="round";ctx.lineJoin="round";
    boltPath(points);ctx.strokeStyle="#7130ff";ctx.shadowColor="#8b35ff";ctx.shadowBlur=24;ctx.lineWidth=11;ctx.stroke();
    boltPath(points);ctx.strokeStyle="#c58aff";ctx.shadowColor="#d7aaff";ctx.shadowBlur=13;ctx.lineWidth=5.5;ctx.stroke();
    boltPath(points);ctx.strokeStyle="#fff7ff";ctx.shadowColor="#ffffff";ctx.shadowBlur=5;ctx.lineWidth=2;ctx.stroke();
    [4,7,10].forEach(function(anchor,index){
      var base=points[anchor],dir=index%2===0?-1:1;
      var branch=[{x:base.x,y:base.y},{x:base.x+dir*10,y:base.y+7},{x:base.x+dir*(20+index*3),y:base.y+13},{x:base.x+dir*(27+index*3)+Math.sin(seed+index)*5,y:base.y+23}];
      boltPath(branch);ctx.strokeStyle="#b77aff";ctx.shadowColor="#a74dff";ctx.shadowBlur=12;ctx.lineWidth=3.2;ctx.stroke();
      boltPath(branch);ctx.strokeStyle="#f2e7ff";ctx.shadowBlur=4;ctx.lineWidth=1.1;ctx.stroke();
    });
    ctx.fillStyle="rgba(245,225,255,.95)";ctx.shadowColor="#a64dff";ctx.shadowBlur=20;
    ctx.beginPath();ctx.arc(m.x,m.y,5+(1-(now-m.at)/260)*5,0,Math.PI*2);ctx.fill();ctx.restore();
  });
}
function drawBeastFireGifs(now){
  if(!canvas||!gifLayer)return;var scale=syncGifLayer();if(!scale)return;var fires=S.beastFires||[];
  while(fireGifNodes.length<fires.length){
    var im=document.createElement("img");im.alt="";im.draggable=false;im.src=ASSET+"Огонь.gif";
    im.style.cssText="position:absolute;display:none;pointer-events:none;object-fit:fill;max-width:none;max-height:none;border:0;";
    gifLayer.appendChild(im);fireGifNodes.push(im);
  }
  for(var i=0;i<fireGifNodes.length;i++){
    var node=fireGifNodes[i],f=fires[i];
    if(!f||!f.spawned||now>=f.endAt){node.style.display="none";continue;}
    node.style.display="block";node.style.left=((f.x-f.radius)*scale.sx)+"px";node.style.top=((f.y-f.radius)*scale.sy)+"px";
    node.style.width=(f.radius*2*scale.sx)+"px";node.style.height=(f.radius*2*scale.sy)+"px";
  }
}
function drawAttackEffects(now) {
  var a=S.attack;
  if(a&&a.type==="vortexSlash"){image("vortex",a.cx-48,a.cy-48,96,96,1,(a.vortexAngle||0)+VORTEX_ROTATION_OFFSET);} else if(a&&a.type==="vortex"&&!a.launched){image("vortex",a.cx-24,a.cy-24,48,48,1,(S.now-a.start)*.012+VORTEX_ROTATION_OFFSET);}
  S.vortexHazards.forEach(function(v){var z=VORTEX_RENDER_SIZE;if(v.noPull){ctx.save();ctx.globalAlpha=.10;ctx.strokeStyle="#b9a2ff";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(v.x,v.y,v.outerRadius,0,Math.PI*2);ctx.stroke();ctx.restore();}image("vortex",v.x-z/2,v.y-z/2,z,z,1,v.angle+VORTEX_ROTATION_OFFSET);});
  if(a&&a.type==="beastWill")drawBeastWillEffects(now);
  if(a&&a.type==="rumble")a.waves.forEach(function(w){
    var alpha=clamp(1-w.r/560,.12,.55);
    ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle="#fff";ctx.fillStyle="rgba(255,255,255,.035)";
    ctx.lineWidth=7;ctx.beginPath();ctx.arc(w.x,w.y,w.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  });
  if(a&&(a.type==="thirdVortexWindup"||a.type==="thirdWhirlWindup"||a.type==="thirdSectionWindup")&&!a.launched){
    var previewOrigin=getThirdPhaseClubOrigin(),previewAim=Math.atan2(player().y-previewOrigin.y,player().x-previewOrigin.x)-Math.PI/2;
    if(a.type==="thirdVortexWindup"){var previewVortexSize=VORTEX_RENDER_SIZE;image("vortex",previewOrigin.x-previewVortexSize/2,previewOrigin.y-previewVortexSize/2,previewVortexSize,previewVortexSize,1,(now-a.start)*.012+VORTEX_ROTATION_OFFSET);}
    else if(a.type==="thirdWhirlWindup"){var previewWhirlSize=VORTEX_RENDER_SIZE*1.5*.6;image("whirl",previewOrigin.x-previewWhirlSize/2,previewOrigin.y-previewWhirlSize/2,previewWhirlSize,previewWhirlSize,1,previewAim);}
    else {var sectionPreviewOrigin={x:S.boss.x,y:S.boss.y},sectionPreviewAngle=Math.atan2(player().y-sectionPreviewOrigin.y,player().x-sectionPreviewOrigin.x)+Math.PI/2,previewSectionSize=Math.max(28,player().size*8.8);image("section",sectionPreviewOrigin.x-previewSectionSize/2,sectionPreviewOrigin.y-previewSectionSize/2,previewSectionSize,previewSectionSize,1,sectionPreviewAngle);}
  }
  if(a&&(a.type==="breath"||a.type==="grabBreath")){
    var line=breathLine(a),dx=line.ex-line.x,dy=line.ey-line.y;
    // Только пользовательская GIF-анимация, ориентированная вдоль прежнего луча.
    showGif("breath",line.x-65,line.y,130,Math.max(1,Math.hypot(dx,dy)),1,Math.atan2(dy,dx)-Math.PI/2);
  }else if(!S.thirdPhaseStage||["breath","knockback","struggleIntro","struggle"].indexOf(S.thirdPhaseStage)<0)hideGif("breath");
  if(a&&a.type==="thirdFuriousFlame"){
    var flameGeo=getFuriousFlameGeometry(a),fd=flameGeo.dimensions;
    if(fd.horizontal)showGif("furiousFlame",flameGeo.origin.x,flameGeo.origin.y-fd.height/2,fd.width,fd.height,1,flameGeo.angle,"0% 50%");
    else showGif("furiousFlame",flameGeo.origin.x-fd.width/2,flameGeo.origin.y,fd.width,fd.height,1,flameGeo.angle-Math.PI/2,"50% 0%");
  }else if(["breath","knockback","struggleIntro","struggle"].indexOf(S.thirdPhaseStage)<0)hideGif("furiousFlame");
  S.attacks.forEach(function(q){
    var slashAngle=Math.atan2(q.vy,q.vx)-Math.PI/2,im=images.slash,drawn=false;
    if(q.kind==="thirdSection"&&q.trail&&q.trail.length>1){ctx.save();ctx.globalAlpha=.30;ctx.strokeStyle="#EC62FF";ctx.shadowColor="#EC62FF";ctx.shadowBlur=6;ctx.lineWidth=10;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(q.trail[0].x,q.trail[0].y);for(var ti=1;ti<q.trail.length;ti++)ctx.lineTo(q.trail[ti].x,q.trail[ti].y);ctx.stroke();ctx.restore();}
    if(q.kind==="thirdWhirl"){
      drawn=image("whirl",q.x-q.size/2,q.y-q.size/2,q.size,q.size,1,slashAngle+(q.rotation||0));
    }else if(q.kind==="thirdSection"){
      drawn=image("section",q.x-q.size/2,q.y-q.size/2,q.size,q.size,1,slashAngle+Math.PI);
    }else if(q.kind==="slash"&&im&&im.complete&&im.naturalWidth){
      var dw=q.size*.8,dh=dw/((im.naturalWidth*.5)/(im.naturalHeight*.88));
      ctx.save();ctx.translate(q.x,q.y);ctx.rotate(slashAngle);
      // Берём область одного слеша и сохраняем её исходные пропорции.
      ctx.drawImage(im,0,0,im.naturalWidth*.5,im.naturalHeight*.88,-dw/2,-dh/2,dw,dh);
      ctx.restore();drawn=true;
    }else if(im&&im.complete&&im.naturalWidth){
      drawn=image("slash",q.x-q.size/2,q.y-q.size/2,q.size,q.size,1,slashAngle);
    }
    if(!drawn){ctx.fillStyle="#ffcc66";ctx.beginPath();ctx.arc(q.x,q.y,q.size/2,0,Math.PI*2);ctx.fill();}
  });
  if(a&&a.type==="grabWarning"){
    ctx.save();ctx.strokeStyle="rgba(255,23,23,.6)";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(a.ox,a.oy);ctx.lineTo(a.ex,a.ey);ctx.stroke();ctx.restore();
    text("❗",S.boss.x,S.boss.y-55,32,"#ff2222");
  }
  if(a&&a.type==="bite")showGif("bite",0,0,400,500,1);else hideGif("bite");
}
function render(timestamp) {
  var hybridLoopActive=frameUsesHybridFPS&&typeof window.MBIsHybridSimulationStep==="function";
  var simulationStep=!hybridLoopActive||window.MBIsHybridSimulationStep();
  if (simulationStep && typeof window.MBJohnnyTuskShouldSkipSimulationFrame === "function" &&
      window.MBJohnnyTuskShouldSkipSimulationFrame()) simulationStep = false;
  if(!active()){if(!hybridLoopActive)frameId=null;return;}
  // Keep the fight simulation at 60 Hz while allowing display-rate rendering.
  var dt=simulationStep?1/60:0;
  var now=S.now;
  if(simulationStep){
    S.last=timestamp;
  if(!S.thirdPhaseStage&&typeof tickSupers==="function"){try{tickSupers(1 / 60);}catch(e){console.error("[KAIDO] SUPER",e);}}
  if(!active())return;
  if(S.phase==="won"){finishBoss();return;}
  if(S.phase==="lost"||player().hp<=0){finishLoss();return;}
  var fighting=["combat","bite","grabSpin","grabBreath"].indexOf(S.phase)>=0;
  if(combat()&&!S.artifactStage&&!S.thirdPhaseStage){var bottomZoneY=S.thirdPhaseHybrid?300:BEAST_WILL_TRIGGER_Y;if(player().y>=bottomZoneY)S.bottomPresenceMs=Math.min(5000,(S.bottomPresenceMs||0)+dt*1000);else S.bottomPresenceMs=S.thirdPhaseHybrid?0:Math.max(0,(S.bottomPresenceMs||0)-dt*1800);}
  var frozen=fighting&&!S.thirdPhaseStage&&freezeBoss();
  if(!frozen)S.now+=dt*1000;
  var now=S.now;if(S.parryActive&&now>=S.parryActiveUntil)S.parryActive=false;if(!frozen&&combat()&&!S.artifactStage&&S.artifactEquipped&&!(S.superParryUntil>now)){S.superParryChargeMs=(S.superParryChargeMs||0)+dt*1000;var superParryChargeDuration=S.thirdPhaseHybrid?4000:6000;if(S.superParryChargeMs>=superParryChargeDuration){S.superParryChargeMs=0;S.superParryUntil=now+(S.thirdPhaseHybrid?5000:4000);}}if(now<S.stunUntil){touchPoint=null;player().vx=0;player().vy=0;if(S.knockbackUntil>now){player().x+=S.knockbackVX*dt;player().y+=S.knockbackVY*dt;S.knockbackVX*=Math.pow(.18,dt);S.knockbackVY*=Math.pow(.18,dt);clampPlayer();}else{S.knockbackVX=0;S.knockbackVY=0;}}updateKenCharges(now);updatePhaseMusic(timestamp);updateBeastFires(now);updateVortexHazards(now,dt);
  if(combat()&&!S.artifactStage&&!S.artifactTriggered&&S.firstAttackAt&&(now-S.firstAttackAt>=45000||player().hp<player().maxHp*.5||S.hp<S.maxHp*.75))beginArtifactSequence(now,timestamp);
  if(S.artifactStage)updateArtifactSequence(now,dt);
  if(S.thirdPhaseStage)updateThirdPhaseSequence(now,dt);
  if(fighting){
    if(combat()&&!S.thirdPhaseStage&&(!S.artifactStage||S.artifactStage==="ready")&&now>=S.stunUntil&&!freezePlayer()){if(S.kenDash)updateKenDash(now);else movePlayer(dt);}
    if(!frozen&&!S.artifactStage&&!S.thirdPhaseStage){
      if(S.thirdPhaseHybrid){if(now>=S.nextAttackAt&&combat())chooseAttack(now);updateAttack(now,dt);updateHybridBossDodge(now);if(combat()&&!S.attack&&!S.dodge&&!S.hybridDodge)turnBossTo(0,dt);}
      else if(S.dodge)updateBossDodge(now);
      else {if(now>=S.nextAttackAt&&combat())chooseAttack(now);updateAttack(now,dt);if(combat()&&!S.attack&&!S.dodge)turnBossTo(0,dt);}
      if(S.phase!=="lost")updateProjectiles(now,dt);
    }
    if(!S.artifactStage&&!S.thirdPhaseStage&&S.phase!=="lost"&&now>=S.stunUntil&&!S.kenDash&&!S.parryActive)shootPlayer(now,dt);
    if(S.artifactEquipped)updateArtifactSlashes(now,dt);
  }
  if(S.phase==="won"){finishBoss();return;}
  if(S.phase==="lost"){finishLoss();return;}

  if(S.phase==="combat"&&!S.thirdPhaseStage&&S.firstAttackAt&&!S.firstAttackTimerStarted){S.firstAttackTimerStarted=true;S.firstAttackTimerAt=S.firstAttackAt;}
  if(S.phase==="combat"&&!S.thirdPhaseStage&&S.restoreAfterAppear&&now-S.restoreAt>=45&&!S.artifactStage){
    S.hp=Math.min(S.maxHp,S.hp+10000);S.restoreAt=now;
    if(S.hp>=S.maxHp){S.hp=S.maxHp;S.restoreAfterAppear=false;S.invulnerable=false;S.nextAttackAt=now+ATTACK_PAUSE;setSkillControlsLocked(false);}
  }
  if(S.phase==="fakehp") {
    var fakeDropProgress=clamp((now-S.fakeHpDropAt)/Math.max(1,S.fakeHpDropDuration),0,1);
    S.fakeHp=Math.max(0,S.maxHp*(1-fakeDropProgress));
    if(S.fakeHp<=0){S.fakeHp=0;S.shake=12;if(typeof playArenaSound==="function")playArenaSound(58,"sawtooth",.22,.13);S.phase="kingLine";say("Король зверей: кто тут расшумелся. Ты?!",now);S.transitionAt=now+5000;}
  } else if(S.phase==="kingLine"&&now>=S.transitionAt) {
    S.phase="reviveLine";say("Хотел меня так легко убить?",now);S.transitionAt=now+5000;
  } else if(S.phase==="reviveLine"&&now>=S.transitionAt) {
    S.phase="restoring";S.hp=0;S.restoreAt=now;
  } else if(S.phase==="restoring"&&now-S.restoreAt>=900) {
    S.phase="fall";S.hp=0;S.dialogue="";S.fallStartAt=now+1000;S.fallImpactPlayed=false;S.transitionAt=now+1500;S.crackAt=0;S.boss.y=20;play("phaseStart",true);S.phaseMusicStartedAt=performance.now();
  } else if(S.phase==="fall") {
    if(now>=S.fallStartAt&&S.boss.y<140){S.boss.y=Math.min(140,S.boss.y+dt*550);if(S.boss.y>=140&&!S.fallImpactPlayed){S.fallImpactPlayed=true;S.crackAt=now;play("impact",true);}}
    if(now>=S.transitionAt){S.phase="lastWords";say("Король зверей: Последние слова?",now);S.transitionAt=now+5000;}
  } else if(S.phase==="lastWords"&&now>=S.transitionAt) {
    S.phase="transform";S.transitionAt=now+1800;S.transformGifStarted=true;S.dragon=false;restartGif("transform");
  } else if(S.phase==="transform"&&now>=S.transitionAt) {
    S.phase="combat";S.hp=0;S.restoreAfterAppear=true;S.restoreAt=now;S.invulnerable=true;S.dragon=true;S.boss.scale=1.6;S.boss.x=Math.random()<.5?95:305;S.boss.y=125;S.nextAttackAt=now+5000;S.nextShotAt=now+240;S.phraseUntil=now+1000;
  }
  if(!S.attack&&!S.dodge&&!S.artifactStage)S.boss.y=clamp(S.boss.y,48,235);
  if(!frozen&&S.boss.moveUntil&&now>=S.boss.moveUntil)S.boss.moveUntil=0;
  updateDodgeTrails(dt);
  }
  if(hybridLoopActive&&simulationStep&&typeof window.MBIsLastFixedStep==="function"&&!window.MBIsLastFixedStep())return;
  now=S.now;
  ctx.clearRect(0,0,400,500);ctx.fillStyle="#07090e";ctx.fillRect(0,0,400,500);
  ctx.strokeStyle="rgba(255,255,255,.07)";ctx.lineWidth=1;for(var x=0;x<400;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,500);ctx.stroke();}for(var y=0;y<500;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(400,y);ctx.stroke();}
  if(typeof window.MBDrawJohnnyHorseLowLayer==="function"){try{window.MBDrawJohnnyHorseLowLayer(ctx);}catch(e){}}
  drawThirdPhaseFlameUnderlay();
  drawDodgeTrails();
  if(S.phase!=="transform"&&S.thirdPhaseStage!=="transform")hideGif("transform");
  if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine") {
     // До трансформации шкала остаётся на экране, но сам Кайдо ещё не показан.
  } else {
    var bossVisible=["fall","lastWords","transform","combat","bite","grabSpin","grabBreath","won","lost"].indexOf(S.phase)>=0;
    if(bossVisible){
      var transformElapsed=S.phase==="transform"?1800-(S.transitionAt-now):-1;
      if(S.phase==="transform"){
        // GIF начинается в тот же момент, когда исчезает базовая модель, и длится ровно 1 с.
        if(transformElapsed>=0&&transformElapsed<1000){
          S.dragon=false;
        }else{
          hideGif("transform");
          S.dragon=transformElapsed>=1000;
        }
      }
      var hurtVisible=(S.thirdPhaseHurtUntil||0)>now||now-(S.lastDamageAt||0)<260;
      var bossKey=S.thirdPhaseHybrid?((hurtVisible&&images.hybridHurt&&images.hybridHurt.complete&&images.hybridHurt.naturalWidth)?"hybridHurt":"hybrid"):(S.dragon?((hurtVisible&&images.dragonHurt&&images.dragonHurt.complete&&images.dragonHurt.naturalWidth)?"dragonHurt":"dragon"):"base"),size=S.thirdPhaseHybrid?THIRD_PHASE_BOSS_SIZE:(S.dragon?132:70);
      var drawBossX=S.boss.x+(now<(S.boss.shakeUntil||0)?(Math.random()-.5)*8:0)+(S.shake>0?(Math.random()-.5)*S.shake:0);S.shake=Math.max(0,S.shake-dt*30);
      drawHybridBossDodgeTrail();
      if(S.crackAt&&now-S.crackAt<1800)image("crack",drawBossX-52,S.boss.y-5,104,104,now-S.crackAt<900?1:clamp(2-(now-S.crackAt)/900,0,1));
      if(!(S.phase==="transform"&&transformElapsed>=0&&transformElapsed<1000)){
        if(!image(bossKey,drawBossX-size/2,S.boss.y-size/2,size,size,S.boss.alpha,S.boss.angle)){ctx.fillStyle="#a66c35";ctx.beginPath();ctx.arc(drawBossX,S.boss.y,size/2,0,Math.PI*2);ctx.fill();}
      }
      if(S.phase==="transform"&&transformElapsed>=0&&transformElapsed<1000)showGif("transform",S.boss.x-66,S.boss.y-66,132,132,1);
      if(S.thirdPhaseHybrid){var clubSize=size*.658,clubImage=images.club;if(clubImage&&clubImage.complete&&clubImage.naturalWidth){ctx.save();ctx.globalAlpha=S.boss.alpha===undefined?1:S.boss.alpha;ctx.translate(drawBossX,S.boss.y);ctx.rotate((S.boss.angle||0)+(S.clubAngleOffset||0));ctx.translate(-size*.65,0);ctx.rotate(-40*Math.PI/180);ctx.drawImage(clubImage,-clubSize/2,-clubSize/2,clubSize,clubSize);ctx.restore();}}
      drawHybridBossDodgeCharges();
    }
  }
  drawAttackEffects(now);drawBeastFireGifs(now);
  if(typeof renderSuperVisuals==="function"){ctx.save();try{renderSuperVisuals(ctx);}catch(e){console.error("[KAIDO] SUPER visuals",e);}finally{ctx.restore();}}
  if(typeof updateTakabaConfidenceDisplay==="function")updateTakabaConfidenceDisplay();
  if(S.phase!=="bite"&&S.phase!=="grabSpin"&&S.phase!=="grabBreath")drawPlayer();
  if(S.artifactEquipped&&S.parryAnimUntil>now){var parrySize=S.player.size*5.2;image("parryFlash",S.parryFlashX-parrySize/2,S.parryFlashY-parrySize/2,parrySize,parrySize,1);}
  drawArtifactScene(now);
  drawThirdPhaseScene(now);

  var preCombatBar=["fakehp","kingLine","reviveLine","restoring","fall","lastWords","transform"].indexOf(S.phase)>=0;
  if(preCombatBar)bar(20,8,360,14,S.fakeHp,S.maxHp,"#e33","МОЛОДОЙ КАЙДО");
  else drawBar();
  // Внутренний таймер работает, но отображение над полосой HP скрыто.
  if(S.dialogue&&((S.artifactStage==="dialogue"||S.artifactStage==="ready")||now-S.dialogueAt<5000)) {
    var shown=Math.min(S.dialogue.length,Math.floor((now-S.dialogueAt)/20));
    if(shown>S.dialogueIndex){S.dialogueIndex=shown;if(typeof playArenaSound==="function")playArenaSound(720,"square",0.025,0.008);}
    ctx.save();ctx.fillStyle="rgba(0,0,0,.82)";ctx.fillRect(20,60,360,42);ctx.strokeStyle="#d3a85d";ctx.strokeRect(20,60,360,42);
    text(S.dialogue.slice(0,shown),200,86,13,"#fff");ctx.restore();
  }
  if(now<S.antiHealUntil)text("АНТИХИЛ "+Math.ceil((S.antiHealUntil-now)/1000)+"с",200,420,12,"#ff7777");
  if(now<S.stunUntil)text("ОГЛУШЕНИЕ",200,400,12,"#ff7777");
  drawOwnEffects(dt);drawPlayerBar();
  if(S.thirdPhaseStage==="struggle")drawThirdPhasePrompts(now);else if(thirdPhasePromptLayer)thirdPhasePromptLayer.style.display="none";
  setSkillControlsLocked(locked()||!!S.artifactStage||!!S.thirdPhaseStage);updateHud();
  if(!hybridLoopActive&&active())frameId=requestAnimationFrame(render);
}
function click(ev) {
  if(!active())return;
  if(S.thirdPhaseStage==="struggle"&&ev&&ev.clientX!==undefined){if(performance.now()<S.thirdPhaseSuppressClickUntil)return;registerThirdPhaseClick(point(ev),S.now);return;}
  if(S.thirdPhaseStage){
    if(performance.now()<S.thirdPhaseSuppressClickUntil)return;
    if(S.thirdPhaseStage==="reveal1"||S.thirdPhaseStage==="reveal2")advanceThirdPhaseDialogue(S.now);
    return;
  }
  if(S.artifactStage==="ready"&&ev&&ev.clientX!==undefined){touchPoint=point(ev);return;}
  if(S.artifactEquipped&&ev&&ev.clientX!==undefined){
    // Синтетический click после touchend не должен снова задавать цель движения или считаться вторым тапом.
    if(locked()||performance.now()<S.suppressKenClickUntil||(ev.sourceCapabilities&&ev.sourceCapabilities.firesTouchEvents))return;
    var target=point(ev);if(!(window._joystick&&window._joystick.enabled))touchPoint=target;
    handleKenTap(target,S.now);return;
  }
  if(S.phase==="fakehp"||S.phase==="kingLine"||S.phase==="reviveLine"||S.phase==="fall"||S.phase==="lastWords") {
    if(S.phase==="fakehp"){S.fakeHp=0;S.fakeHpDropAt=S.now-S.fakeHpDropDuration;return;}
    if(S.phase==="kingLine"||S.phase==="reviveLine"||S.phase==="lastWords"){S.transitionAt=S.now;return;}
  }
}
function point(t){var r=canvas.getBoundingClientRect();return {x:(t.clientX-r.left)*400/Math.max(1,r.width),y:(t.clientY-r.top)*500/Math.max(1,r.height)};}
function touchStart(e){
  if(!active())return;
  if(S.thirdPhaseStage==="struggle"){if(e.cancelable)e.preventDefault();return;}
  if(S.thirdPhaseStage){if(e.cancelable)e.preventDefault();return;}
  if(locked()){if(e.cancelable)e.preventDefault();return;}
  if(!S.artifactEquipped&&window._joystick&&window._joystick.enabled)return;
  if(touchId===null&&e.changedTouches.length){
    var t=e.changedTouches[0];touchId=t.identifier;touchStartPoint=point(t);touchStartedAt=performance.now();touchDragged=false;
    if(!(window._joystick&&window._joystick.enabled)){touchPoint=touchStartPoint;if(e.cancelable)e.preventDefault();}
    else touchPoint=null;
  }
  // Второй палец задаёт точку рывка, не перехватывая управление движением первого.
  if(S.artifactEquipped&&touchId!==null&&secondaryTouchId===null){
    for(var si=0;si<e.changedTouches.length;si++){
      var st=e.changedTouches[si];if(st.identifier===touchId)continue;
      secondaryTouchId=st.identifier;secondaryTouchStartPoint=point(st);secondaryTouchStartedAt=performance.now();secondaryTouchDragged=false;
      if(e.cancelable)e.preventDefault();break;
    }
  }
}
function touchMove(e){
  if(touchId===null||locked())return;
  for(var i=0;i<e.touches.length;i++){
    if(e.touches[i].identifier===touchId){
      var target=point(e.touches[i]);
      if(touchStartPoint&&Math.hypot(target.x-touchStartPoint.x,target.y-touchStartPoint.y)>8)touchDragged=true;
      if(!(window._joystick&&window._joystick.enabled)){touchPoint=target;if(e.cancelable)e.preventDefault();}
    }else if(e.touches[i].identifier===secondaryTouchId){
      var secondaryTarget=point(e.touches[i]);
      if(secondaryTouchStartPoint&&Math.hypot(secondaryTarget.x-secondaryTouchStartPoint.x,secondaryTarget.y-secondaryTouchStartPoint.y)>8)secondaryTouchDragged=true;
      if(e.cancelable)e.preventDefault();
    }
  }
}
function touchEnd(e){
  if(!active())return;
  if(S.thirdPhaseStage==="struggle"&&e.type!=="touchcancel"&&e.changedTouches.length){registerThirdPhaseClick(point(e.changedTouches[0]),S.now);S.thirdPhaseSuppressClickUntil=performance.now()+450;return;}
  if(S.thirdPhaseStage){
    if(e.type!=="touchcancel"&&(S.thirdPhaseStage==="reveal1"||S.thirdPhaseStage==="reveal2")){
      advanceThirdPhaseDialogue(S.now);S.thirdPhaseSuppressClickUntil=performance.now()+450;
    }
    return;
  }
  if(locked()&&e.type!=="touchcancel")click(e);
  if(S.artifactEquipped)S.suppressKenClickUntil=performance.now()+450;
  // Отпускание второго пальца запускает рывок к месту касания, не сбрасывая первый палец.
  for(var si=0;si<e.changedTouches.length;si++){if(e.changedTouches[si].identifier===secondaryTouchId){
    var secondaryTarget=point(e.changedTouches[si]);
    var secondaryTap=e.type!=="touchcancel"&&!locked()&&!secondaryTouchDragged&&secondaryTouchStartPoint&&performance.now()-secondaryTouchStartedAt<=250&&Math.hypot(secondaryTarget.x-secondaryTouchStartPoint.x,secondaryTarget.y-secondaryTouchStartPoint.y)<=8;
    secondaryTouchId=null;secondaryTouchStartPoint=null;secondaryTouchStartedAt=0;secondaryTouchDragged=false;
    if(secondaryTap&&S.artifactEquipped)startKenDash(secondaryTarget,S.now);
    break;
  }}
  for(var i=0;i<e.changedTouches.length;i++){if(e.changedTouches[i].identifier===touchId){
    var target=point(e.changedTouches[i]),isTap=e.type!=="touchcancel"&&!locked()&&!touchDragged&&touchStartPoint&&performance.now()-touchStartedAt<=250&&Math.hypot(target.x-touchStartPoint.x,target.y-touchStartPoint.y)<=8;
    // Отпускание пальца всегда прекращает движение, включая экипированный артефакт.
    touchId=null;touchPoint=null;touchStartPoint=null;touchStartedAt=0;touchDragged=false;
    if(S.artifactEquipped){
      if(isTap)handleKenTap(target,S.now);
      else{S.lastKenTapAt=0;S.lastKenTapPoint=null;}
    }
    break;
  }}
}
function resetKaidoPlayerInput(){
  touchId=null;touchPoint=null;touchStartPoint=null;touchStartedAt=0;touchDragged=false;
  secondaryTouchId=null;secondaryTouchStartPoint=null;secondaryTouchStartedAt=0;secondaryTouchDragged=false;
  if(typeof keys!=="undefined"&&keys)Object.keys(keys).forEach(function(k){keys[k]=false;});
  var j=window._joystick;
  if(j){
    j.active=false;j.touchId=null;j.targetVectorX=0;j.targetVectorY=0;j.currentVectorX=0;j.currentVectorY=0;j.vectorX=0;j.vectorY=0;
    if(Number.isFinite(j.baseX))j.knobX=j.baseX;
    if(Number.isFinite(j.baseY))j.knobY=j.baseY;
  }
}
function releaseThirdPhaseControlLocks(){
  S.stunUntil=0;
  if(typeof _superState!=="undefined"&&_superState){
    _superState.takabaTimeStop=false;
    _superState.garouTimeStop=false;
    _superState.usoppStunTimer=0;
    _superState.dioTimeStopWindupUntil=0;
  }
  resetKaidoPlayerInput();
}
function bindInput(){
  canvas.addEventListener("click",click);canvas.addEventListener("touchstart",touchStart,{passive:false});
  canvas.addEventListener("touchmove",touchMove,{passive:false});canvas.addEventListener("touchend",touchEnd);
  canvas.addEventListener("touchcancel",touchEnd);
}
function unbindInput(){
  touchId=null;touchPoint=null;touchStartPoint=null;touchStartedAt=0;touchDragged=false;
  secondaryTouchId=null;secondaryTouchStartPoint=null;secondaryTouchStartedAt=0;secondaryTouchDragged=false;if(!canvas)return;
  canvas.removeEventListener("click",click);canvas.removeEventListener("touchstart",touchStart);
  canvas.removeEventListener("touchmove",touchMove);canvas.removeEventListener("touchend",touchEnd);
  canvas.removeEventListener("touchcancel",touchEnd);
}
function install() {
  loadMedia();originalWin=window.winArena;
  window.winArena=function(){if(phaseOne()){beginPhase2();return;}if(active()){if(S.phase==="won")finishBoss();return;}if(originalWin)return originalWin.apply(this,arguments);};
  var oldStart=window.startArena,oldStop=window.stopArena,oldToggle=window.toggleSuper;
  if(oldStop)window.stopArena=function(){
    var resumeMenuMusic=!!(active()&&S&&S.menuMusicWasPlaying);
    // resetAllSupers должен видеть контекст текущего босса при очистке.
    if(active()&&typeof resetAllSupers==="function")resetAllSupers();
    stopFight();
    var result=oldStop.apply(this,arguments);
    if(resumeMenuMusic&&!window.__mbExclusiveBossMusicOwner&&typeof window.startBattleMusic==="function"){try{window.startBattleMusic();}catch(e){}}
    return result;
  };
  if(oldStart)window.startArena=function(w){
    if(active())window.stopArena();
    var r=oldStart.apply(this,arguments);
    if(phaseOne()){
      var skipFirstPhaseIntro=false;
      try{
        if(isModeratorMode())window.localStorage.removeItem("mbKaidoPhase2ReplaySkip");
        else{
          skipFirstPhaseIntro=window.localStorage.getItem("mbKaidoPhase2ReplaySkip")==="1";
          if(!skipFirstPhaseIntro)window.localStorage.setItem("mbKaidoPhase2ReplaySkip","1");
        }
      }catch(e){}
      setSkillControlsLocked(true);
      var n=document.getElementById("arenaBossName");if(n)n.innerText="МОЛОДОЙ КАЙДО · Избегайте зубов дракона";
      if(skipFirstPhaseIntro){beginPhase2(true);return r;}
    }
    return r;
  };
  if(oldToggle)window.toggleSuper=function(){if(phaseOne()||locked()||(active()&&(S.artifactStage||S.thirdPhaseStage)))return;return oldToggle.apply(this,arguments);};
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest?e.target.closest("[data-mb-skill-slot],.btn-super,#whitebeardSkillBtn,#antiSpiralVoidSkillBtn,#gurrenToggleBtn,#gurrenBackBtn,#gurrenDrillBtn"):null;
    if(!t)return;
    if(phaseOne()||locked()||(active()&&(S.artifactStage||S.thirdPhaseStage))){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();return;}
    if(active()&&combat())tryBossDodge(S.now);
  },true);
  window.addEventListener("keydown",function(e){
    var physicalKey=mbGetPhysicalKey(e),skillKey=["1","2","3","4","5","e","r","f","g","c","q"].indexOf(physicalKey)>=0;
    if(locked()||(active()&&(S.artifactStage||S.thirdPhaseStage)&&skillKey)){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();return;}
    if(active()&&combat()&&!S.artifactStage&&!e.repeat&&skillKey)tryBossDodge(S.now);
  },true);
  console.info("[KAIDO] Independent arena loaded");
}
window.MBKaidoIsActive=active;
window.MBKaidoBeginPhase2=beginPhase2;
window.MBKaidoGetContext=context;
window.MBKaidoGetJohnnyTuskHazardArrays=function(){
  if(!active()||!S)return [];
  return [S.attacks,S.vortexHazards,S.beastFires].filter(function(list){return Array.isArray(list);});
};
window.MBKaidoGetState=function(){return active()?S.phase:"idle";};
window.MBKaidoCanControl=function(){return combat()&&!locked()&&(!S.artifactStage||S.artifactStage==="ready")&&!S.thirdPhaseStage;};
window.MBKaidoUnlockAutoAttack=function(){if(active())S.autoAttackUnlocked=true;};
window.MBKaidoClearAttacks=function(){if(active()){S.attacks.length=0;S.attack=null;S.nextAttackAt=S.now+300;if(["bite","grabSpin","grabBreath"].indexOf(S.phase)>=0){S.phase="combat";S.stunUntil=0;clampPlayer();}}};
window.MBKaidoDamagePlayer=damagePlayer;
window.MBKaidoActivateSlashBoost=function(){if(!active()||!S.artifactEquipped||S.phase!=="combat"||S.thirdPhaseStage||S.now<(S.testSlashBoostReadyAt||0))return false;S.testSlashBoostUntil=S.now+7000;S.testSlashBoostReadyAt=S.now+7000;updateHud();return true;};
window.MBKaidoTestRevive=function(v){if(active()&&window.__mbBossTestMode)player().hp=clamp(Number(v)||1,1,player().maxHp);};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);else install();

})();
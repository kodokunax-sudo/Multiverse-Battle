// ============================================================
// MULTIVERSE BATTLE — COOKING MINI-GAME
// Three-stage timing challenge: heat, flip, remove from the pan.
// Ingredients and stars are only consumed when the result is claimed.
// ============================================================
(function () {
    "use strict";

    var overlay = null;
    var styleNode = null;
    var frameId = 0;
    var keyHandler = null;
    var previousBodyOverflow = "";
    var session = null;

    var STAGES = [
        { title: "Разогрей сковороду", short: "КОНТРОЛЬ ЖАРА", duration: 18000 },
        { title: "Обжарь первую сторону", short: "ПЕРВАЯ СТОРОНА", duration: 18000 },
        { title: "Поймай момент переворота", short: "ПЕРЕВОРОТ", duration: 7000 },
        { title: "Доведи до готовности", short: "ВТОРАЯ СТОРОНА", duration: 18000 }
    ];

    function injectStyles() {
        if (styleNode) return;
        styleNode = document.createElement("style");
        styleNode.id = "mbCookingMiniGameStyles";
        styleNode.textContent = [
            "#mbCookingOverlay{position:fixed;inset:0;z-index:100500;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(4,5,11,.94);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);font-family:Nunito,Arial,sans-serif;color:#f8f5ed;overscroll-behavior:contain}",
            "#mbCookingOverlay *{box-sizing:border-box}",
            ".mb-cook-shell{width:min(720px,100%);max-height:calc(100dvh - 24px);overflow:auto;border:1px solid rgba(244,177,69,.35);border-radius:22px;background:radial-gradient(ellipse at 50% 0%,rgba(184,91,33,.18),transparent 45%),linear-gradient(160deg,#24202a,#11131d 72%);box-shadow:0 24px 90px rgba(0,0,0,.65),0 0 45px rgba(220,117,40,.08);scrollbar-width:thin;scrollbar-color:#80552d transparent}",
            ".mb-cook-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 18px;background:rgba(20,19,28,.94);border-bottom:1px solid rgba(255,255,255,.07);backdrop-filter:blur(8px)}",
            ".mb-cook-brand{display:flex;align-items:center;gap:10px;min-width:0}",
            ".mb-cook-brand-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:linear-gradient(145deg,#6f3c22,#2a1c1c);border:1px solid rgba(255,176,91,.3);font-size:23px;flex:none}",
            ".mb-cook-brand strong{display:block;font-size:16px;letter-spacing:.5px}",
            ".mb-cook-brand small{display:block;margin-top:2px;font-size:10px;color:#a7a0a4;letter-spacing:1.5px;font-weight:900}",
            ".mb-cook-close{width:38px;height:38px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(255,255,255,.06);color:#eee;font-size:20px;cursor:pointer;flex:none}",
            ".mb-cook-body{padding:20px}",
            ".mb-cook-progress{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:18px}",
            ".mb-cook-progress span{height:5px;border-radius:9px;background:rgba(255,255,255,.09);overflow:hidden}",
            ".mb-cook-progress span.done{background:linear-gradient(90deg,#b96d32,#ffd078);box-shadow:0 0 10px rgba(240,169,82,.25)}",
            ".mb-cook-kicker{font-size:10px;letter-spacing:1.8px;font-weight:900;color:#dca05b;text-align:center}",
            ".mb-cook-title{margin:6px 0 7px;text-align:center;font-size:clamp(21px,4vw,29px);font-weight:1000;line-height:1.15}",
            ".mb-cook-copy{max-width:520px;margin:0 auto;color:#b9b2b3;text-align:center;font-size:13px;line-height:1.55}",
            ".mb-cook-scene{position:relative;display:flex;align-items:center;justify-content:center;min-height:190px;margin:20px 0 18px;border:1px solid rgba(255,255,255,.07);border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 50% 82%,rgba(235,112,42,.22),transparent 43%),radial-gradient(ellipse at 50% 0%,rgba(255,201,125,.07),transparent 56%),linear-gradient(180deg,#28232a,#17171d 72%,#101116);isolation:isolate;box-shadow:inset 0 -18px 34px rgba(0,0,0,.22)}",
            ".mb-cook-scene:before{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(115deg,transparent 0 38px,rgba(255,255,255,.018) 39px 40px,transparent 41px 78px);opacity:.45}",
            ".mb-cook-art{position:relative;z-index:1;display:block;width:min(100%,620px);height:auto;max-height:224px;overflow:visible;filter:drop-shadow(0 14px 13px rgba(0,0,0,.28))}",
            ".mb-cook-art .mb-cook-flame{transform-box:fill-box;transform-origin:50% 100%;animation:mbCookFlame .42s ease-in-out infinite alternate}",
            ".mb-cook-art .mb-cook-flame:nth-child(2n){animation-delay:-.21s;animation-duration:.58s}",
            ".mb-cook-art .mb-cook-steam-line{fill:none;stroke:rgba(224,226,228,.48);stroke-width:5;stroke-linecap:round;stroke-dasharray:13 13;animation:mbCookSteamPath 2.4s ease-in-out infinite}",
            ".mb-cook-art .mb-cook-steam-line:nth-of-type(2){animation-delay:-.8s;animation-duration:2.8s}.mb-cook-art .mb-cook-steam-line:nth-of-type(3){animation-delay:-1.4s;animation-duration:2.1s}",
            ".mb-cook-art .mb-cook-spark{fill:#ffd27a;filter:drop-shadow(0 0 5px #ff8e37);transform-box:fill-box;transform-origin:center;animation:mbCookSpark 1.2s ease-out infinite}",
            ".mb-cook-art .mb-cook-spark:nth-of-type(2){animation-delay:-.35s}.mb-cook-art .mb-cook-spark:nth-of-type(3){animation-delay:-.8s}.mb-cook-art .mb-cook-spark:nth-of-type(4){animation-delay:-1.05s}",
            ".mb-cook-art .mb-cook-steak{transform-box:fill-box;transform-origin:center;filter:drop-shadow(0 7px 5px rgba(0,0,0,.35))}",
            ".mb-cook-scene--intro .mb-cook-steak{animation:mbCookRawFloat 2.1s ease-in-out infinite}.mb-cook-scene--heat .mb-cook-steak{animation:mbCookSear 1.05s ease-in-out infinite alternate}",
            ".mb-cook-scene--flip .mb-cook-steak{animation:mbCookFlip .82s cubic-bezier(.35,.05,.6,1) infinite alternate}.mb-cook-scene--finish .mb-cook-steak{animation:mbCookLift 1.35s ease-in-out infinite alternate}.mb-cook-scene--result .mb-cook-steak{animation:mbCookReveal .75s cubic-bezier(.2,.8,.2,1) both}",
            ".mb-cook-art .mb-cook-sear-mark{stroke:rgba(63,28,21,.58);stroke-width:6;stroke-linecap:round;fill:none}.mb-cook-art .mb-cook-fat-line{stroke:rgba(255,221,190,.72);stroke-width:4;stroke-linecap:round;fill:none}",
            ".mb-cook-art .mb-cook-spatula{opacity:0;transform-box:fill-box;transform-origin:88% 90%}.mb-cook-scene--flip .mb-cook-spatula{opacity:1;animation:mbCookSpatula .82s ease-in-out infinite alternate}.mb-cook-scene--finish .mb-cook-spatula{opacity:1;animation:mbCookSpatulaLift 1.35s ease-in-out infinite alternate}",
            ".mb-cook-art .mb-cook-burner-glow{fill:rgba(255,108,38,.22);filter:blur(8px);animation:mbCookBurner 1s ease-in-out infinite alternate}.mb-cook-scene--heat .mb-cook-burner-glow,.mb-cook-scene--flip .mb-cook-burner-glow,.mb-cook-scene--finish .mb-cook-burner-glow{fill:rgba(255,119,38,.36)}",
            ".mb-cook-scene-label{position:absolute;left:12px;bottom:9px;z-index:2;padding:5px 8px;border:1px solid rgba(255,198,120,.16);border-radius:7px;background:rgba(12,13,18,.62);color:#e8bc83;font-size:8px;letter-spacing:1.35px;font-weight:1000}",
            ".mb-cook-scene--result{border-color:rgba(255,201,112,.25);background:radial-gradient(ellipse at 50% 75%,rgba(255,173,68,.22),transparent 48%),linear-gradient(180deg,#2c2526,#17171d 72%,#101116)}",
            "@keyframes mbCookFlame{from{transform:scaleY(.75) scaleX(.9);opacity:.72}to{transform:scaleY(1.13) scaleX(1.08);opacity:1}}",
            "@keyframes mbCookSteamPath{0%{opacity:0;stroke-dashoffset:28;transform:translateY(12px)}35%{opacity:.72}100%{opacity:0;stroke-dashoffset:-28;transform:translateY(-28px)}}",
            "@keyframes mbCookSpark{0%{opacity:0;transform:translate(0,8px) scale(.3)}35%{opacity:1}100%{opacity:0;transform:translate(9px,-28px) scale(1.2)}}",
            "@keyframes mbCookRawFloat{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-3px) rotate(1deg)}}",
            "@keyframes mbCookSear{from{transform:translateY(1px) rotate(-1.5deg) scale(1)}to{transform:translateY(-2px) rotate(1.5deg) scale(1.018)}}",
            "@keyframes mbCookFlip{0%{transform:perspective(230px) rotateY(0deg) rotateZ(-3deg) translateY(0)}48%{transform:perspective(230px) rotateY(82deg) rotateZ(5deg) translateY(-23px)}100%{transform:perspective(230px) rotateY(180deg) rotateZ(2deg) translateY(0)}}",
            "@keyframes mbCookLift{from{transform:translate(0,0) rotate(-2deg)}to{transform:translate(-7px,-16px) rotate(5deg)}}",
            "@keyframes mbCookReveal{0%{transform:scale(.78) rotate(-8deg);opacity:.55}65%{transform:scale(1.08) rotate(3deg)}100%{transform:scale(1) rotate(0);opacity:1}}",
            "@keyframes mbCookSpatula{from{transform:rotate(-7deg) translate(-5px,8px)}to{transform:rotate(8deg) translate(5px,-3px)}}",
            "@keyframes mbCookSpatulaLift{from{transform:rotate(-4deg) translate(0,5px)}to{transform:rotate(8deg) translate(-10px,-14px)}}",
            "@keyframes mbCookBurner{from{opacity:.45;transform:scale(.94)}to{opacity:1;transform:scale(1.06)}}",
            ".mb-cook-progress{grid-template-columns:repeat(4,1fr)}.mb-cook-progress span.active{background:linear-gradient(90deg,#704c32,#d18b4d);box-shadow:0 0 8px rgba(235,157,83,.28)}",
            ".mb-cook-instrument-panel{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}",
            ".mb-cook-instrument{padding:12px;border:1px solid rgba(255,255,255,.09);border-radius:13px;background:linear-gradient(155deg,rgba(255,255,255,.055),rgba(8,10,15,.55))}",
            ".mb-cook-instrument-head{display:flex;justify-content:space-between;gap:8px;color:#a8a2a0;font-size:9px;font-weight:1000;letter-spacing:1px}",
            ".mb-cook-instrument-value{margin:5px 0 8px;color:#f5d6a5;font-size:23px;line-height:1;font-weight:1000;font-variant-numeric:tabular-nums}",
            ".mb-cook-meter{height:9px;overflow:hidden;border-radius:20px;background:#090c12;border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 2px 4px rgba(0,0,0,.7)}.mb-cook-meter i{display:block;width:0;height:100%;border-radius:20px;background:linear-gradient(90deg,#5b9b81,#e6c36b,#e36a42);transition:width .12s linear}",
            ".mb-cook-instrument small{display:block;margin-top:7px;color:#817e83;font-size:9px;line-height:1.4}",
            ".mb-cook-heat-controls{display:flex;align-items:center;gap:8px;margin-top:10px}",
            ".mb-cook-heat-button{width:43px;height:38px;border:1px solid rgba(255,191,111,.26);border-radius:10px;background:linear-gradient(180deg,#40302a,#211b1b);color:#ffd39b;font-size:20px;font-weight:1000;cursor:pointer;touch-action:manipulation}",
            ".mb-cook-heat-button:active{transform:translateY(1px);filter:brightness(1.25)}.mb-cook-heat-readout{flex:1;text-align:center;color:#e8c99e;font-size:10px;font-weight:900}",
            ".mb-cook-progress-card{margin:10px 0;padding:12px;border:1px solid rgba(255,255,255,.08);border-radius:13px;background:rgba(0,0,0,.22)}",
            ".mb-cook-progress-card-head{display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;color:#b5aba4;font-size:10px;font-weight:900;letter-spacing:.7px}.mb-cook-progress-card-head strong{color:#f3c98e;font-variant-numeric:tabular-nums}",
            ".mb-cook-side-meter{height:12px;position:relative;overflow:hidden;border-radius:12px;background:linear-gradient(90deg,#643f39,#b47b4a 48%,#deaf65 68%,#5a332b 100%);box-shadow:inset 0 2px 4px rgba(0,0,0,.65)}.mb-cook-side-meter i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d98c59,#f8d18c);transition:width .12s linear}",
            ".mb-cook-action-row{display:grid;gap:8px;margin-top:12px}.mb-cook-flip-track{height:42px;border-radius:12px;background:linear-gradient(90deg,#613b32,#b47a3e 42%,#e0bd78 50%,#b47a3e 58%,#613b32);border:1px solid rgba(255,255,255,.16);position:relative;overflow:hidden}",
            ".mb-cook-flip-target{position:absolute;top:0;bottom:0;background:rgba(255,239,183,.2);border-left:2px solid #fff0b0;border-right:2px solid #fff0b0}.mb-cook-flip-center{position:absolute;top:0;bottom:0;background:rgba(255,255,255,.55)}.mb-cook-flip-marker{position:absolute;top:-3px;bottom:-3px;width:5px;transform:translateX(-50%);border-radius:5px;background:#fff;box-shadow:0 0 9px white,0 0 16px #ffc76f}",
            ".mb-cook-hint{margin-top:8px;color:#aaa1a0;font-size:10px;text-align:center;line-height:1.45}.mb-cook-result-list--four{grid-template-columns:repeat(4,1fr)}",
            "@media(max-width:540px){.mb-cook-instrument-panel{gap:7px}.mb-cook-instrument{padding:9px}.mb-cook-instrument-value{font-size:20px}.mb-cook-result-list--four{grid-template-columns:repeat(2,1fr)}.mb-cook-heat-button{width:40px}}",
            ".mb-cook-phase-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 9px}",
            ".mb-cook-phase-tag{font-size:10px;font-weight:1000;letter-spacing:1.4px;color:#e7b77a}",
            ".mb-cook-clock{font-size:12px;font-weight:900;color:#f0d4a7;font-variant-numeric:tabular-nums}",
            ".mb-cook-track{position:relative;height:34px;border:1px solid rgba(255,255,255,.16);border-radius:11px;background:linear-gradient(90deg,#6b2828 0%,#9b542f 22%,#b88c43 50%,#9b542f 78%,#6b2828 100%);box-shadow:inset 0 3px 8px rgba(0,0,0,.55);overflow:hidden}",
            ".mb-cook-track:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),rgba(0,0,0,.18) calc(10% - 1px),rgba(0,0,0,.18) 10%)}",
            ".mb-cook-zone{position:absolute;top:0;bottom:0;background:rgba(255,214,116,.28);border-left:2px solid #ffdc83;border-right:2px solid #ffdc83;box-shadow:0 0 18px rgba(255,197,92,.35)}",
            ".mb-cook-sweet{position:absolute;top:0;bottom:0;background:rgba(255,245,199,.48);border-left:1px solid #fff4ce;border-right:1px solid #fff4ce}",
            ".mb-cook-marker{position:absolute;top:-3px;bottom:-3px;width:4px;border-radius:4px;background:#fff;box-shadow:0 0 9px #fff,0 0 18px #ffd27d;transform:translateX(-50%)}",
            ".mb-cook-track-legend{display:flex;justify-content:space-between;margin-top:6px;color:#817c83;font-size:9px;font-weight:800;letter-spacing:.5px}",
            ".mb-cook-feedback{min-height:38px;margin:13px 0 9px;text-align:center;font-size:13px;line-height:1.45;color:#c8c0c0}",
            ".mb-cook-feedback strong{color:#ffcf82}",
            ".mb-cook-primary{display:block;width:100%;min-height:49px;margin-top:10px;padding:12px 16px;border:0;border-radius:13px;background:linear-gradient(135deg,#e99b42,#b95127);box-shadow:0 7px 22px rgba(176,82,37,.23);color:#24170f;font:1000 14px Nunito,Arial,sans-serif;cursor:pointer;touch-action:manipulation}",
            ".mb-cook-primary:active{transform:translateY(1px);filter:brightness(.94)}",
            ".mb-cook-secondary{display:block;width:100%;min-height:43px;margin-top:8px;padding:10px 14px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.055);color:#ddd;font:800 12px Nunito,Arial,sans-serif;cursor:pointer;touch-action:manipulation}",
            ".mb-cook-cost{display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-top:13px;color:#aaa;font-size:11px;font-weight:800}",
            ".mb-cook-cost b{color:#f0c17d}",
            ".mb-cook-score{display:grid;place-items:center;width:104px;height:104px;margin:18px auto 12px;border-radius:50%;border:3px solid #dca15d;background:radial-gradient(circle,#473020,#211b20 72%);box-shadow:0 0 26px rgba(229,157,77,.13);font-size:30px;font-weight:1000;color:#ffdc9c}",
            ".mb-cook-result-list{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0}",
            ".mb-cook-result-item{padding:10px 7px;border-radius:11px;text-align:center;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.06)}",
            ".mb-cook-result-item b{display:block;color:#f3c27e;font-size:17px}",
            ".mb-cook-result-item small{display:block;margin-top:3px;color:#999;font-size:9px;font-weight:900;letter-spacing:.5px}",
            ".mb-cook-outcome{padding:14px;border:1px solid rgba(255,207,130,.24);border-radius:14px;background:rgba(203,119,54,.08);text-align:center}",
            ".mb-cook-outcome-icon{font-size:34px}",
            ".mb-cook-outcome strong{display:block;margin-top:4px;font-size:17px}",
            ".mb-cook-outcome small{display:block;margin-top:5px;color:#b9b0a8;line-height:1.45}",
            ".mb-cook-footnote{text-align:center;margin-top:12px;color:#77717a;font-size:10px;line-height:1.45}",
            "@media(max-width:540px){#mbCookingOverlay{padding:7px}.mb-cook-shell{max-height:calc(100dvh - 14px);border-radius:16px}.mb-cook-head{padding:11px 12px}.mb-cook-body{padding:14px 12px 16px}.mb-cook-brand-icon{width:36px;height:36px}.mb-cook-brand strong{font-size:14px}.mb-cook-scene{min-height:125px;margin:15px 0}.mb-cook-pan{transform:scale(.88) perspective(180px) rotateX(-8deg)}.mb-cook-result-list{gap:5px}.mb-cook-result-item{padding:8px 3px}}",
            "@media(prefers-reduced-motion:reduce){.mb-cook-art *,.mb-cook-score{animation:none!important;transition:none!important}}"
        ].join("\n");
        document.head.appendChild(styleNode);
    }

    function makeOverlay() {
        injectStyles();
        overlay = document.createElement("div");
        overlay.id = "mbCookingOverlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Мини-игра готовки");
        overlay.addEventListener("click", onOverlayClick);
        previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.body.appendChild(overlay);
    }

    function header() {
        return '<div class="mb-cook-shell">' +
            '<div class="mb-cook-head">' +
                '<div class="mb-cook-brand"><div class="mb-cook-brand-icon">🍳</div><div><strong>Кухня</strong><small>MULTIVERSE BATTLE · COOKING</small></div></div>' +
                '<button class="mb-cook-close" type="button" data-mb-cook-action="cancel" aria-label="Отменить готовку" title="Отменить">×</button>' +
            '</div><div class="mb-cook-body">';
    }

    function footer() {
        return '</div></div>';
    }

    function progressBars(active) {
        var html = '<div class="mb-cook-progress">';
        for (var i = 0; i < 3; i++) html += '<span class="' + (i < active ? "done" : "") + '"></span>';
        return html + '</div>';
    }

    // Собственная векторная модель кухни: сковорода, конфорка, стейк, лопатка, пар и искры.
    // SVG-модели встроены в скрипт, поэтому не требуют загрузки внешних картинок.
    function scene(phase, score, outcomeId) {
        var meatType = "raw";
        if (phase === "flip" || phase === "finish") meatType = "seared";
        if (phase === "result") {
            meatType = outcomeId === "perfect_cooked_meat" ? "perfect" : outcomeId === "burnt_meat" ? "burnt" : "cooked";
            if (!outcomeId && Number(score) < 50) meatType = "burnt";
            else if (!outcomeId && Number(score) >= 96) meatType = "perfect";
        }
        var palette = {
            raw: ["#ee9a9c","#c95761","#873b49"], seared: ["#d98a50","#a94e35","#6e302b"],
            cooked: ["#d58a45","#94502e","#542d27"], perfect: ["#ffd17a","#c86b34","#703526"], burnt: ["#65504a","#30282a","#17191d"]
        }[meatType];
        var spatula = phase === "flip" || phase === "finish"
            ? '<g class="mb-cook-spatula"><path d="M477 22 L371 111" stroke="#a9adb5" stroke-width="15" stroke-linecap="round"/><path d="M480 19 L472 27" stroke="#f4f4f1" stroke-width="5" stroke-linecap="round"/><path d="M349 91 Q374 82 390 99 L379 125 Q360 128 342 112 Z" fill="#c6cbd2" stroke="#777e89" stroke-width="4"/><path d="M351 99 L379 106" stroke="#eef0f3" stroke-width="3" stroke-linecap="round"/></g>'
            : "";
        var sparks = phase === "intro" ? "" : '<circle class="mb-cook-spark" cx="153" cy="139" r="3"/><circle class="mb-cook-spark" cx="463" cy="127" r="2.5"/><circle class="mb-cook-spark" cx="205" cy="83" r="2"/><circle class="mb-cook-spark" cx="424" cy="71" r="2.8"/>';
        var flameOpacity = phase === "intro" ? ".48" : "1";
        var label = phase === "intro" ? "СЫРОЕ МЯСО" : phase === "heat" ? "ЖАР И КОРОЧКА" : phase === "flip" ? "ПЕРЕВОРОТ НА ЛОПАТКЕ" : phase === "finish" ? "ПОСЛЕДНИЕ СЕКУНДЫ" : "ГОТОВОЕ БЛЮДО";
        return '<div class="mb-cook-scene mb-cook-scene--' + phase + '">' +
            '<svg class="mb-cook-art" viewBox="0 0 620 250" role="img" aria-label="Анимированная модель мяса на сковороде">' +
                '<defs>' +
                    '<linearGradient id="mbCookMeatFill" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="' + palette[0] + '"/><stop offset=".55" stop-color="' + palette[1] + '"/><stop offset="1" stop-color="' + palette[2] + '"/></linearGradient>' +
                    '<linearGradient id="mbCookPanFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#777b83"/><stop offset=".18" stop-color="#343840"/><stop offset=".72" stop-color="#171a21"/><stop offset="1" stop-color="#555861"/></linearGradient>' +
                    '<linearGradient id="mbCookPanInside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45464b"/><stop offset="1" stop-color="#17191e"/></linearGradient>' +
                    '<linearGradient id="mbCookFlameFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a1"/><stop offset=".4" stop-color="#ff9a38"/><stop offset="1" stop-color="#e84b24" stop-opacity=".08"/></linearGradient>' +
                '</defs>' +
                '<ellipse cx="310" cy="218" rx="206" ry="15" fill="rgba(0,0,0,.35)"/><ellipse class="mb-cook-burner-glow" cx="306" cy="205" rx="160" ry="20"/>' +
                '<g opacity="' + flameOpacity + '">' +
                    '<path class="mb-cook-flame" d="M170 207 Q151 180 174 163 Q177 184 190 190 Q194 168 208 159 Q224 190 207 208 Z" fill="url(#mbCookFlameFill)"/>' +
                    '<path class="mb-cook-flame" d="M245 208 Q226 184 249 165 Q252 184 265 190 Q271 169 282 162 Q298 189 281 208 Z" fill="url(#mbCookFlameFill)"/>' +
                    '<path class="mb-cook-flame" d="M332 208 Q313 181 338 160 Q341 183 354 190 Q358 169 374 158 Q388 191 369 208 Z" fill="url(#mbCookFlameFill)"/>' +
                    '<path class="mb-cook-flame" d="M404 208 Q390 185 410 168 Q414 185 426 190 Q432 173 444 166 Q458 191 441 208 Z" fill="url(#mbCookFlameFill)"/>' +
                '</g>' +
                '<path d="M420 145 L554 159 Q569 161 565 174 L559 185 Q557 191 542 188 L412 173 Z" fill="#252a32" stroke="#777d87" stroke-width="5"/><path d="M438 153 L547 165" stroke="#aeb4bd" stroke-width="3" opacity=".55" stroke-linecap="round"/>' +
                '<path d="M133 143 Q135 198 180 213 Q306 251 435 213 Q482 198 486 143 Z" fill="url(#mbCookPanFill)" stroke="#858991" stroke-width="6"/>' +
                '<ellipse cx="310" cy="145" rx="179" ry="59" fill="#858991" stroke="#b3b7bd" stroke-width="5"/><ellipse cx="310" cy="145" rx="166" ry="49" fill="url(#mbCookPanInside)" stroke="#343840" stroke-width="5"/>' +
                '<path d="M161 145 Q190 112 247 103" fill="none" stroke="#d3d5d9" stroke-width="4" opacity=".35" stroke-linecap="round"/>' +
                '<g class="mb-cook-steak"><ellipse cx="309" cy="148" rx="94" ry="20" fill="rgba(0,0,0,.34)"/>' +
                    '<path d="M226 112 Q232 87 259 82 Q278 64 304 78 Q333 64 355 86 Q386 91 390 117 Q399 143 376 153 Q349 164 322 155 Q293 171 268 155 Q237 163 221 141 Q211 126 226 112 Z" fill="url(#mbCookMeatFill)" stroke="' + (meatType === "burnt" ? "#211d1e" : "#713b35") + '" stroke-width="7" stroke-linejoin="round"/>' +
                    '<path d="M246 105 Q258 87 278 91 M298 88 Q313 82 328 94 M350 104 Q364 101 373 116" class="mb-cook-fat-line" opacity="' + (meatType === "raw" ? ".9" : ".5") + '"/>' +
                    '<path d="M242 124 Q257 115 272 123 M283 138 Q299 129 315 135 M337 121 Q352 115 365 123" class="mb-cook-sear-mark" opacity="' + (meatType === "raw" ? ".14" : meatType === "burnt" ? ".9" : ".72") + '"/>' +
                    '<path d="M260 99 Q270 96 278 103 M326 105 Q337 100 345 108" class="mb-cook-fat-line" stroke-width="2" opacity=".55"/><ellipse cx="282" cy="116" rx="5" ry="3" fill="rgba(255,224,190,.55)"/><ellipse cx="349" cy="137" rx="4" ry="2.5" fill="rgba(255,220,184,.4)"/>' +
                '</g>' + spatula +
                '<g><path class="mb-cook-steam-line" d="M238 82 Q219 62 238 41 Q257 21 240 8"/><path class="mb-cook-steam-line" d="M311 69 Q291 47 313 27 Q331 10 315 -8"/><path class="mb-cook-steam-line" d="M382 83 Q365 61 385 42 Q403 23 389 7"/></g>' +
                sparks +
            '</svg><div class="mb-cook-scene-label">' + label + '</div></div>';
    }
    function costText() {
        var isModer = typeof mode !== "undefined" && mode === "moder";
        return '<div class="mb-cook-cost"><span>🥩 1 сырое мясо</span><span>⭐ <b>' + (isModer ? "БЕСПЛАТНО · МОДЕР" : "10 за готовку") + '</b></span></div>';
    }

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function progressBars(active) {
        var out = '<div class="mb-cook-progress">';
        for (var i = 0; i < STAGES.length; i++) out += '<span class="' + (i < active ? "done" : i === active ? "active" : "") + '"></span>';
        return out + '</div>';
    }

    function renderIntro() {
        overlay.innerHTML = header() +
            '<div class="mb-cook-kicker">КУХНЯ · РЕЖИМ ШЕФ-ПОВАРА</div>' +
            '<h2 class="mb-cook-title">Приготовь стейк правильно</h2>' +
            '<p class="mb-cook-copy">Контролируй температуру сковороды, получи корочку с двух сторон, поймай точный момент переворота и не пересуши середину.</p>' +
            scene("intro") +
            '<div class="mb-cook-instrument-panel">' +
                '<div class="mb-cook-instrument"><div class="mb-cook-instrument-head"><span>🌡 ТЕМПЕРАТУРА</span><span>165–190°C</span></div><div class="mb-cook-instrument-value">КОНТРОЛЬ ЖАРА</div><small>Сковорода нагревается и остывает с задержкой. Учитывай тепловую инерцию.</small></div>' +
                '<div class="mb-cook-instrument"><div class="mb-cook-instrument-head"><span>🥩 ПРОЖАРКА</span><span>2 стороны</span></div><div class="mb-cook-instrument-value">НЕ СПЕШИ</div><small>Ранний переворот оставит мясо бледным. Слишком долгий нагрев пересушит его.</small></div>' +
            '</div>' +
            '<div class="mb-cook-result-list mb-cook-result-list--four">' +
                '<div class="mb-cook-result-item"><b>01</b><small>РАЗОГРЕВ</small></div>' +
                '<div class="mb-cook-result-item"><b>02</b><small>ПЕРВАЯ СТОРОНА</small></div>' +
                '<div class="mb-cook-result-item"><b>03</b><small>ПЕРЕВОРОТ</small></div>' +
                '<div class="mb-cook-result-item"><b>04</b><small>ФИНИШ</small></div>' +
            '</div>' +
            '<div class="mb-cook-feedback">Кнопки − и + регулируют огонь. На клавиатуре используй стрелки. Пробел выполняет основное действие этапа.</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="begin">🔥 Начать готовку</button>' +
            costText() +
            '<div class="mb-cook-footnote">Отмена не расходует мясо и звёзды. Оплата происходит только после получения блюда.</div>' +
            footer();
    }

    function beginStage() {
        if (!session || session.stage >= STAGES.length) return;
        session.state = "active";
        session.startedAt = performance.now();
        session.lastFrameAt = session.startedAt;
        session.remaining = STAGES[session.stage].duration;

        if (session.stage === 0) {
            session.heat = 54; session.panTemp = 32; session.hold = 0;
            session.tempError = 0; session.tempElapsed = 0; session.overheat = 0;
        } else if (session.stage === 1) {
            session.cookProgress = 0; session.burn = 0; session.coreTemp = 24;
            session.sideTempError = 0; session.sideElapsed = 0;
        } else if (session.stage === 2) {
            session.flipPosition = 3 + Math.random() * 12;
            session.flipDirection = 1; session.flipTarget = 42 + Math.random() * 16;
            session.flipZone = 7.2;
        } else if (session.stage === 3) {
            session.cookProgress = 0; session.sideTempError = 0; session.sideElapsed = 0;
        }

        renderStage();
        cancelFrame();
        frameId = requestAnimationFrame(tick);
    }

    function heatPanel(showSide, showCore) {
        var html = '<div class="mb-cook-instrument-panel">' +
            '<div class="mb-cook-instrument">' +
                '<div class="mb-cook-instrument-head"><span>🌡 ТЕМПЕРАТУРА СКОВОРОДЫ</span><span id="mbCookTempState">НАГРЕВ</span></div>' +
                '<div class="mb-cook-instrument-value"><span id="mbCookTempValue">32</span>°C</div>' +
                '<div class="mb-cook-meter"><i id="mbCookTempFill"></i></div>' +
                '<small>Рабочий диапазон 165–190°C. Слишком сильный жар сожжёт корочку.</small>' +
            '</div>' +
            '<div class="mb-cook-instrument">' +
                '<div class="mb-cook-instrument-head"><span>🔥 МОЩНОСТЬ ГОРЕЛКИ</span><span id="mbCookHeatValue">54%</span></div>' +
                '<div class="mb-cook-instrument-value" id="mbCookHeatLabel">СРЕДНИЙ ЖАР</div>' +
                '<div class="mb-cook-meter"><i id="mbCookHeatFill" style="width:54%"></i></div>' +
                '<div class="mb-cook-heat-controls"><button class="mb-cook-heat-button" type="button" data-mb-cook-action="heat-down">−</button><div class="mb-cook-heat-readout">РЕГУЛИРУЙ ТЕПЛО</div><button class="mb-cook-heat-button" type="button" data-mb-cook-action="heat-up">+</button></div>' +
            '</div></div>';
        if (showSide) html += '<div class="mb-cook-progress-card"><div class="mb-cook-progress-card-head"><span>🥩 ПРОЖАРКА СТОРОНЫ</span><strong><span id="mbCookSideValue">0</span>%</strong></div><div class="mb-cook-side-meter"><i id="mbCookSideFill"></i></div><div class="mb-cook-hint">Удобное окно для переворота или снятия: 58–72%.</div></div>';
        if (showCore) html += '<div class="mb-cook-progress-card"><div class="mb-cook-progress-card-head"><span>🌡 ТЕМПЕРАТУРА В ЦЕНТРЕ</span><strong><span id="mbCookCoreValue">24</span>°C</strong></div><div class="mb-cook-side-meter"><i id="mbCookCoreFill"></i></div><div class="mb-cook-hint">Цель: примерно 58–66°C. Перегрев сушит середину.</div></div>';
        return html;
    }

    function renderStage() {
        var n = session.stage;
        var cfg = STAGES[n];
        var isFlip = n === 2;
        var copy = n === 0 ? "Разогрей сковороду. Подбери мощность и удерживай температуру в рабочем диапазоне." :
            n === 1 ? "Обжарь первую сторону. Подбирай огонь и нажми «Перевернуть», когда корочка схватится." :
            n === 2 ? "Нажми, когда движущийся указатель попадёт в узкую светлую зону." :
            "Вторая сторона готовится быстрее. Следи за прожаркой и температурой в центре, затем сними стейк.";
        overlay.innerHTML = header() + progressBars(n) +
            '<div class="mb-cook-kicker">ЭТАП ' + (n + 1) + ' ИЗ 4 · ' + cfg.short + '</div>' +
            '<h2 class="mb-cook-title">' + cfg.title + '</h2><p class="mb-cook-copy">' + copy + '</p>' +
            scene(n === 0 || n === 1 ? "heat" : n === 2 ? "flip" : "finish") +
            (isFlip ?
                '<div class="mb-cook-phase-row"><span class="mb-cook-phase-tag">ТОЧНОСТЬ ПЕРЕВОРОТА</span><span class="mb-cook-clock" id="mbCookClock">7.0с</span></div>' +
                '<div class="mb-cook-flip-track"><div class="mb-cook-flip-target" style="left:' + (session.flipTarget - session.flipZone / 2) + '%;width:' + session.flipZone + '%"></div><div class="mb-cook-flip-center" style="left:' + (session.flipTarget - 1.1) + '%;width:2.2%"></div><div class="mb-cook-flip-marker" id="mbCookFlipMarker" style="left:' + session.flipPosition + '%"></div></div>' +
                '<div class="mb-cook-track-legend"><span>РАНО</span><span>ЛОВИ МОМЕНТ</span><span>ПОЗДНО</span></div>' +
                '<div class="mb-cook-feedback" id="mbCookFeedback">Один точный щелчок. Промах ухудшит качество, но не отменит готовку.</div>' +
                '<button class="mb-cook-primary" type="button" data-mb-cook-action="strike">🍳 ПЕРЕВЕРНУТЬ!</button>' :
                heatPanel(n === 1 || n === 3, n === 3) +
                (n === 0 ?
                    '<div class="mb-cook-progress-card"><div class="mb-cook-progress-card-head"><span>⌛ СТАБИЛЬНОСТЬ ЖАРА</span><strong><span id="mbCookHoldValue">0.0</span> / 2.3с</strong></div><div class="mb-cook-side-meter"><i id="mbCookHoldFill"></i></div></div><div class="mb-cook-feedback" id="mbCookFeedback">Сковорода нагревается. Меняй мощность горелки.</div>' :
                    '<div class="mb-cook-feedback" id="mbCookFeedback">Следи за корочкой и температурой. Не допускай перегрева.</div><div class="mb-cook-action-row"><button class="mb-cook-primary" type="button" data-mb-cook-action="' + (n === 1 ? "flip" : "remove") + '">' + (n === 1 ? "🍳 ПЕРЕВЕРНУТЬ МЯСО" : "🍽️ СНЯТЬ С ОГНЯ") + '</button></div>')
            ) + costText() + footer();
        updateHud();
    }

    function heatTarget() { return 32 + session.heat * 1.88; }

    function updatePanHeat(dt) {
        session.panTemp += (heatTarget() - session.panTemp) * Math.min(1, dt * .42);
        // Разогрев не штрафуется за начальный холод: считаем точность только
        // после приближения к рабочему диапазону.
        if (session.stage === 0 && session.panTemp >= 155 && session.panTemp <= 200) {
            session.tempElapsed = (session.tempElapsed || 0) + dt;
            session.tempError = (session.tempError || 0) + Math.abs(session.panTemp - 177) * dt;
        }
        if (session.stage === 0 && session.panTemp > 205) session.overheat = (session.overheat || 0) + dt;
    }

    function updateCookingSide(dt) {
        updatePanHeat(dt);
        var t = session.panTemp;
        var rate = t < 140 ? .2 : t < 158 ? .52 : t <= 193 ? 1 : t <= 207 ? 1.12 : 1.22;
        session.cookProgress = clamp(session.cookProgress + 7.1 * rate * dt, 0, 100);
        if (t > 203) session.burn = (session.burn || 0) + (t - 203) * .045 * dt;
        if (t < 145) session.burn = Math.max(0, (session.burn || 0) - .2 * dt);
        if (session.coreTemp !== undefined) session.coreTemp += Math.max(0, t - session.coreTemp) * .014 * dt;
        session.sideTempError = (session.sideTempError || 0) + Math.abs(t - 178) * dt;
        session.sideElapsed = (session.sideElapsed || 0) + dt;
    }

    function updateHud() {
        if (!session) return;
        var v = document.getElementById("mbCookTempValue"); if (v) v.textContent = Math.round(session.panTemp || 0);
        v = document.getElementById("mbCookTempFill"); if (v) v.style.width = clamp(((session.panTemp - 40) / 180) * 100, 0, 100) + "%";
        v = document.getElementById("mbCookTempState");
        if (v) { v.textContent = session.panTemp < 155 ? "СЛАБО" : session.panTemp <= 190 ? "НОРМА" : session.panTemp <= 205 ? "ГОРЯЧО" : "ПЕРЕГРЕВ"; v.className = session.panTemp >= 165 && session.panTemp <= 190 ? "mb-cook-temp-good" : session.panTemp > 205 ? "mb-cook-temp-warning" : ""; }
        v = document.getElementById("mbCookHeatValue"); if (v) v.textContent = Math.round(session.heat) + "%";
        v = document.getElementById("mbCookHeatFill"); if (v) v.style.width = session.heat + "%";
        v = document.getElementById("mbCookHeatLabel"); if (v) v.textContent = session.heat < 35 ? "ТИХИЙ ЖАР" : session.heat < 65 ? "СРЕДНИЙ ЖАР" : session.heat < 86 ? "СИЛЬНЫЙ ЖАР" : "МАКСИМУМ";
        v = document.getElementById("mbCookSideValue"); if (v) v.textContent = Math.round(session.cookProgress || 0);
        v = document.getElementById("mbCookSideFill"); if (v) v.style.width = clamp(session.cookProgress || 0, 0, 100) + "%";
        v = document.getElementById("mbCookCoreValue"); if (v) v.textContent = Math.round(session.coreTemp || 0);
        v = document.getElementById("mbCookCoreFill"); if (v) v.style.width = clamp(((session.coreTemp || 0) / 85) * 100, 0, 100) + "%";
        v = document.getElementById("mbCookHoldValue"); if (v) v.textContent = (session.hold || 0).toFixed(1);
        v = document.getElementById("mbCookHoldFill"); if (v) v.style.width = clamp(((session.hold || 0) / 2.3) * 100, 0, 100) + "%";
        v = document.getElementById("mbCookFlipMarker"); if (v) v.style.left = session.flipPosition + "%";
        v = document.getElementById("mbCookClock"); if (v) v.textContent = (Math.max(0, session.remaining || 0) / 1000).toFixed(1) + "с";
        var steak = overlay && overlay.querySelector ? overlay.querySelector(".mb-cook-steak") : null;
        if (steak && session.cookProgress !== undefined) steak.style.filter = "saturate(" + (.72 + clamp(session.cookProgress / 100, 0, 1) * .55) + ") sepia(" + (clamp(session.cookProgress / 100, 0, 1) * .28) + ") drop-shadow(0 7px 5px rgba(0,0,0,.35))";
    }

    function changeHeat(delta) { if (session && session.state === "active" && session.stage !== 2) { session.heat = clamp(session.heat + delta, 0, 100); updateHud(); } }

    function heatScore() {
        var averageDeviation = session.tempElapsed ? session.tempError / session.tempElapsed : Math.abs(session.panTemp - 177);
        return Math.round(clamp(100 - averageDeviation * 1.45 - (session.overheat || 0) * 2.5 + (session.hold >= 2.3 ? 5 : 0), 0, 100));
    }

    function firstSideScore() {
        var p = session.cookProgress || 0, averageDeviation = session.sideElapsed ? session.sideTempError / session.sideElapsed : Math.abs(session.panTemp - 178);
        var score = 100 - Math.abs(p - 65) * 1.55 - (session.burn || 0) * 3.8 - averageDeviation * .18;
        if (p < 48) score -= 14;
        if (p > 82) score -= (p - 82) * 1.3;
        return Math.round(clamp(score, 0, 100));
    }

    function flipScore() {
        var d = Math.abs(session.flipPosition - session.flipTarget), half = session.flipZone / 2;
        if (d <= 1.1) return 100;
        if (d <= half) return Math.round(96 - (d - 1.1) / Math.max(1, half - 1.1) * 20);
        return Math.round(clamp(58 - (d - half) * 5.2, 0, 58));
    }

    function finalScore() {
        var p = session.cookProgress || 0, core = session.coreTemp || 0;
        var averageDeviation = session.sideElapsed ? session.sideTempError / session.sideElapsed : Math.abs(session.panTemp - 178);
        var score = 100 - Math.abs(p - 65) * 1.35 - Math.abs(core - 62) * 1.35 - (session.burn || 0) * 4.2 - averageDeviation * .12;
        if (p < 48) score -= 18;
        if (p > 82) score -= (p - 82) * 1.8;
        if (core < 48) score -= 10;
        if (core > 72) score -= (core - 72) * 1.8;
        return Math.round(clamp(score, 0, 100));
    }

    function scoreLabel(score) {
        return score >= 94 ? "Отличный контроль. Всё получилось почти идеально." :
            score >= 78 ? "Хорошая работа. Есть небольшие потери качества." :
            score >= 58 ? "Съедобно, но жар или тайминг ушёл от идеала." :
            "Этап выполнен с ошибками. Попробуй внимательнее управлять процессом.";
    }

    function lockStage(score, timeout) {
        if (!session || session.state !== "active") return;
        cancelFrame();
        session.scores.push(Math.round(clamp(score, 0, 100)));
        session.state = "stepResult";
        if (session.stage === 3) renderFinal(); else renderStepResult(session.scores[session.stage], !!timeout);
    }

    function renderStepResult(score, timeout) {
        var cfg = STAGES[session.stage];
        var labels = ["Сковорода вышла на рабочую температуру.", "Первая сторона обжарена. Не задерживай переворот.", "Мясо перевёрнуто. Осталось довести середину до нужной температуры."];
        var grade = score >= 94 ? "ОТЛИЧНО" : score >= 78 ? "ХОРОШАЯ РАБОТА" : score >= 55 ? "ЕСТЬ ПОТЕРИ" : "ПРОМАХ";
        overlay.innerHTML = header() + progressBars(session.stage + 1) +
            '<div class="mb-cook-kicker">ЭТАП ' + (session.stage + 1) + ' ЗАВЕРШЁН · ' + cfg.short + '</div>' +
            '<h2 class="mb-cook-title">' + grade + '</h2><div class="mb-cook-score">' + score + '</div>' +
            '<p class="mb-cook-copy">' + scoreLabel(score) + (timeout ? " Время вышло." : "") + '</p>' +
            scene(session.stage === 2 ? "flip" : "heat") +
            '<div class="mb-cook-feedback">' + labels[session.stage] + '</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="next">Следующий этап →</button>' +
            costText() + footer();
    }

    function getOutcome() {
        var s = session.scores;
        var avg = Math.round(s[0] * .22 + s[1] * .25 + s[2] * .18 + s[3] * .35);
        var min = Math.min.apply(Math, s);
        if (avg >= 86 && min >= 68) return { id:"perfect_cooked_meat", icon:"🥩✨", name:"Идеально жареное мясо", detail:"Ровная корочка с двух сторон и сочная середина. Работа шеф-повара!", average:avg };
        if (avg >= 54) return { id:"cooked_meat", icon:"🍖", name:"Жареное мясо", detail:"Хорошая прожарка, но несколько моментов можно было сделать точнее.", average:avg };
        return { id:"burnt_meat", icon:"🥓", name:"Подгоревшее мясо", detail:"Жар и тайминг вышли из-под контроля. В следующий раз получится лучше.", average:avg };
    }

    function renderFinal() {
        session.state = "final";
        session.outcome = getOutcome();
        var o = session.outcome;
        overlay.innerHTML = header() + progressBars(4) +
            '<div class="mb-cook-kicker">ЗАКАЗ ГОТОВ · ИТОГОВАЯ ОЦЕНКА</div>' +
            scene("result", o.average, o.id) +
            '<h2 class="mb-cook-title">' + o.name + '</h2><div class="mb-cook-score">' + o.average + '</div>' +
            '<div class="mb-cook-outcome"><div class="mb-cook-outcome-icon">' + o.icon + '</div><strong>' + o.name + '</strong><small>' + o.detail + '</small></div>' +
            '<div class="mb-cook-result-list mb-cook-result-list--four">' +
                '<div class="mb-cook-result-item"><b>' + session.scores[0] + '</b><small>ЖАР</small></div>' +
                '<div class="mb-cook-result-item"><b>' + session.scores[1] + '</b><small>КОРОЧКА</small></div>' +
                '<div class="mb-cook-result-item"><b>' + session.scores[2] + '</b><small>ПЕРЕВОРОТ</small></div>' +
                '<div class="mb-cook-result-item"><b>' + session.scores[3] + '</b><small>ФИНИШ</small></div>' +
            '</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="collect">🍽️ Забрать блюдо</button>' +
            '<button class="mb-cook-secondary" type="button" data-mb-cook-action="cancel">Отменить и не тратить ресурсы</button>' +
            costText() +
            '<div class="mb-cook-footnote">Мясо и 10⭐ будут списаны только после нажатия «Забрать блюдо».</div>' + footer();
    }

    function nextStage() {
        if (!session || session.state !== "stepResult") return;
        session.stage++;
        beginStage();
    }

    function tick(now) {
        if (!session || session.state !== "active") return;
        var dt = Math.min(.06, Math.max(0, (now - session.lastFrameAt) / 1000));
        session.lastFrameAt = now;
        session.remaining = Math.max(0, STAGES[session.stage].duration - (now - session.startedAt));

        if (session.stage === 0) {
            updatePanHeat(dt);
            if (session.panTemp >= 165 && session.panTemp <= 190) session.hold += dt;
            else session.hold = Math.max(0, session.hold - dt * .8);
            updateHud();
            var info = document.getElementById("mbCookFeedback");
            if (info) info.textContent = session.panTemp < 165 ? "Сковорода холодная. Добавь немного огня." :
                session.panTemp > 190 ? "Слишком жарко! Убавь мощность, пока масло не задымилось." :
                "Отлично! Удерживай температуру в рабочем диапазоне.";
            if (session.hold >= 2.3) { lockStage(heatScore(), false); return; }
        } else if (session.stage === 1 || session.stage === 3) {
            updateCookingSide(dt);
            updateHud();
            var sideInfo = document.getElementById("mbCookFeedback");
            if (sideInfo) sideInfo.textContent = session.panTemp > 205 ? "Перегрев! Убавь огонь, корочка начинает гореть." :
                session.panTemp < 150 ? "Сковорода остывает. Добавь жар, иначе мясо будет томиться." :
                session.cookProgress < 50 ? "Дай стороне схватиться. Контролируй мощность горелки." :
                session.cookProgress <= 74 ? "Хорошее окно! Скоро пора переворачивать или снимать." :
                "Осторожно, уже близко к передержке!";
        } else {
            session.flipPosition += session.flipDirection * 88 * dt;
            if (session.flipPosition >= 98) { session.flipPosition = 98; session.flipDirection = -1; }
            if (session.flipPosition <= 2) { session.flipPosition = 2; session.flipDirection = 1; }
            updateHud();
        }

        if (session.remaining <= 0) {
            if (session.stage === 0) lockStage(heatScore() - (session.hold < .8 ? 18 : 0), true);
            else if (session.stage === 1) lockStage(firstSideScore() - 12, true);
            else if (session.stage === 2) lockStage(flipScore() - 18, true);
            else lockStage(finalScore() - 15, true);
            return;
        }
        frameId = requestAnimationFrame(tick);
    }

    function collectResult() {
        if (!session || session.state !== "final" || !session.outcome) return;
        if (typeof window.completeMeatCooking !== "function") {
            var note = overlay.querySelector(".mb-cook-footnote");
            if (note) note.textContent = "Не удалось связаться с инвентарём. Ничего не списано. Закрой окно и попробуй ещё раз.";
            return;
        }
        var success = false;
        try { success = window.completeMeatCooking(session.outcome.id) === true; }
        catch (error) { console.error("[COOKING] Ошибка выдачи:", error); }
        if (!success) {
            var feedback = overlay.querySelector(".mb-cook-footnote");
            if (feedback) feedback.textContent = "Блюдо не выдано. Проверь мясо, 10⭐ и свободное место. Ресурсы не списаны.";
            return;
        }
        closeMiniGame();
    }

    function onOverlayClick(event) {
        var target = event.target && event.target.closest ? event.target.closest("[data-mb-cook-action]") : null;
        if (!target || !overlay || !overlay.contains(target)) return;
        var action = target.getAttribute("data-mb-cook-action");
        if (action === "cancel") closeMiniGame();
        else if (action === "begin" && session && session.state === "intro") beginStage();
        else if (action === "next" && session && session.state === "stepResult") nextStage();
        else if (action === "collect" && session && session.state === "final") collectResult();
        else if (action === "heat-up") changeHeat(8);
        else if (action === "heat-down") changeHeat(-8);
        else if (action === "flip" && session && session.state === "active" && session.stage === 1) lockStage(firstSideScore(), false);
        else if (action === "strike" && session && session.state === "active" && session.stage === 2) lockStage(flipScore(), false);
        else if (action === "remove" && session && session.state === "active" && session.stage === 3) lockStage(finalScore(), false);
    }

    function onKeyDown(event) {
        if (!session || !overlay) return;
        if (event.key === "Escape") { event.preventDefault(); closeMiniGame(); return; }
        if (session.state !== "active") return;
        if (event.key === "ArrowUp" || event.key === "ArrowRight") {
            if (session.stage !== 2) { event.preventDefault(); changeHeat(5); }
            return;
        }
        if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
            if (session.stage !== 2) { event.preventDefault(); changeHeat(-5); }
            return;
        }
        if ((event.code === "Space" || event.key === "Enter") && !event.repeat) {
            var action = session.stage === 1 ? "flip" : session.stage === 2 ? "strike" : session.stage === 3 ? "remove" : "";
            if (action) {
                event.preventDefault();
                var btn = overlay.querySelector('[data-mb-cook-action="' + action + '"]');
                if (btn && !btn.disabled) btn.click();
            }
        }
    }

    function cancelFrame() {
        if (frameId) {
            cancelAnimationFrame(frameId);
            frameId = 0;
        }
    }

    function closeMiniGame() {
        cancelFrame();
        if (keyHandler) {
            document.removeEventListener("keydown", keyHandler, true);
            keyHandler = null;
        }
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        overlay = null;
        session = null;
        if (document.body) document.body.style.overflow = previousBodyOverflow;
    }

    function startCookingMiniGame() {
        if (session) return false;
        if (!document || !document.body) return false;
        if (typeof window.getItemCount === "function" && window.getItemCount("raw_meat") < 1) {
            if (typeof window.showFloatingText === "function") window.showFloatingText("Нет сырого мяса!", "#ff3333");
            return false;
        }
        if (typeof window.closeModal === "function") window.closeModal();

        session = { state: "intro", stage: 0, scores: [], position: 0, direction: 1, target: 50 };
        makeOverlay();
        renderIntro();
        keyHandler = onKeyDown;
        document.addEventListener("keydown", keyHandler, true);
        var startButton = overlay.querySelector('[data-mb-cook-action="begin"]');
        if (startButton) startButton.focus();
        return true;
    }

    window.startCookingMiniGame = startCookingMiniGame;
    window.closeCookingMiniGame = closeMiniGame;
    console.log("[COOKING] Three-stage timing mini-game loaded");
})();
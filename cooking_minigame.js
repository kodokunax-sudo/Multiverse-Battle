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
        {
            title: "Поймай правильный жар",
            short: "РАЗОГРЕВ",
            icon: "🔥",
            instruction: "Маркер движется по шкале температуры. Нажми, когда он войдёт в золотую зону.",
            button: "🔥 Проверить температуру",
            speed: 34,
            duration: 12000,
            zone: 30,
            sweet: 11
        },
        {
            title: "Переверни мясо",
            short: "ПЕРЕВОРОТ",
            icon: "🍳",
            instruction: "Первая сторона схватилась. Поймай узкое окно и переверни кусок, не уронив его.",
            button: "🍳 Перевернуть",
            speed: 39,
            duration: 11000,
            zone: 27,
            sweet: 10
        },
        {
            title: "Не передержи!",
            short: "СНЯТИЕ С ОГНЯ",
            icon: "⏱️",
            instruction: "Последний момент: сними мясо с огня точно по таймингу. Здесь окно самое узкое.",
            button: "🥩 Снять с огня",
            speed: 44,
            duration: 10000,
            zone: 24,
            sweet: 9
        }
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

    function renderIntro() {
        overlay.innerHTML = header() +
            '<div class="mb-cook-kicker">ПОДГОТОВКА ИНГРЕДИЕНТА</div>' +
            '<h2 class="mb-cook-title">Приготовь мясо сам</h2>' +
            '<p class="mb-cook-copy">Три точных действия отделяют сочное мясо от подгоревшего. Следи за маркером и нажимай в нужный момент.</p>' +
            scene("intro") +
            '<div class="mb-cook-result-list">' +
                '<div class="mb-cook-result-item"><b>1</b><small>ПОЙМАТЬ ЖАР</small></div>' +
                '<div class="mb-cook-result-item"><b>2</b><small>ПЕРЕВЕРНУТЬ</small></div>' +
                '<div class="mb-cook-result-item"><b>3</b><small>СНЯТЬ С ОГНЯ</small></div>' +
            '</div>' +
            '<div class="mb-cook-feedback">В каждом этапе есть широкая золотая зона и узкая идеальная точка. Чем точнее попадания, тем лучше блюдо.</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="begin">🔥 Разжечь плиту</button>' +
            costText() +
            '<div class="mb-cook-footnote">Отмена не расходует мясо и звёзды. Оплата происходит только после получения блюда.</div>' +
            footer();
    }

    function beginStage() {
        if (!session || session.stage >= STAGES.length) return;
        var cfg = STAGES[session.stage];
        session.state = "active";
        session.position = 5 + Math.random() * 12;
        session.direction = 1;
        session.target = 25 + Math.random() * 50;
        session.startedAt = performance.now();
        session.lastFrameAt = session.startedAt;
        session.remaining = cfg.duration;
        session.zone = cfg.zone;
        session.sweet = cfg.sweet;
        renderStage();
        cancelFrame();
        frameId = requestAnimationFrame(tick);
    }

    function renderStage() {
        var cfg = STAGES[session.stage];
        var left = session.target - cfg.zone / 2;
        var sweetLeft = session.target - cfg.sweet / 2;
        overlay.innerHTML = header() +
            progressBars(session.stage) +
            '<div class="mb-cook-kicker">ЭТАП ' + (session.stage + 1) + ' ИЗ 3 · ' + cfg.short + '</div>' +
            '<h2 class="mb-cook-title">' + cfg.title + '</h2>' +
            '<p class="mb-cook-copy">' + cfg.instruction + '</p>' +
            scene(session.stage === 0 ? "heat" : session.stage === 1 ? "flip" : "finish") +
            '<div class="mb-cook-phase-row"><span class="mb-cook-phase-tag">ЗОЛОТАЯ ЗОНА · ИДЕАЛЬНАЯ ТОЧКА В ЦЕНТРЕ</span><span class="mb-cook-clock" id="mbCookClock">--.-с</span></div>' +
            '<div class="mb-cook-track" id="mbCookTrack">' +
                '<div class="mb-cook-zone" style="left:' + left + '%;width:' + cfg.zone + '%"></div>' +
                '<div class="mb-cook-sweet" style="left:' + sweetLeft + '%;width:' + cfg.sweet + '%"></div>' +
                '<div class="mb-cook-marker" id="mbCookMarker" style="left:' + session.position + '%"></div>' +
            '</div>' +
            '<div class="mb-cook-track-legend"><span>СЛАБО</span><span>ТОЧНОСТЬ</span><span>ПЕРЕЖАР</span></div>' +
            '<div class="mb-cook-feedback" id="mbCookFeedback">Нажми один раз в нужный момент. Промах снизит качество блюда, но не отменит всю готовку.</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="strike">' + cfg.button + '</button>' +
            costText() +
            footer();
    }

    function tick(now) {
        if (!session || session.state !== "active") return;
        var cfg = STAGES[session.stage];
        var dt = Math.min(0.06, Math.max(0, (now - session.lastFrameAt) / 1000));
        session.lastFrameAt = now;
        session.remaining = Math.max(0, cfg.duration - (now - session.startedAt));

        session.position += session.direction * cfg.speed * dt;
        if (session.position >= 98) { session.position = 98; session.direction = -1; }
        if (session.position <= 2) { session.position = 2; session.direction = 1; }

        var marker = document.getElementById("mbCookMarker");
        if (marker) marker.style.left = session.position + "%";
        var clock = document.getElementById("mbCookClock");
        if (clock) clock.textContent = (session.remaining / 1000).toFixed(1) + "с";

        if (session.remaining <= 0) {
            lockStage(true);
            return;
        }
        frameId = requestAnimationFrame(tick);
    }

    function calculateScore() {
        var distance = Math.abs(session.position - session.target);
        var sweetHalf = session.sweet / 2;
        var zoneHalf = session.zone / 2;
        if (distance <= sweetHalf + 1.2) return 100;
        if (distance <= zoneHalf) {
            return Math.max(72, Math.round(96 - ((distance - sweetHalf) / Math.max(1, zoneHalf - sweetHalf)) * 22));
        }
        return Math.max(0, Math.round(58 - (distance - zoneHalf) * 4.3));
    }

    function scoreLabel(score, timedOut) {
        if (timedOut) return "Время вышло. Мясо ещё можно спасти, но качество пострадало.";
        if (score >= 96) return "Идеально! Ты попал прямо в точку.";
        if (score >= 78) return "Хорошо! Мясо приготовлено почти безупречно.";
        if (score >= 50) return "Есть небольшой промах. Продолжай внимательно.";
        return "Момент упущен. Следующий этап всё ещё можно пройти.";
    }

    function lockStage(timedOut) {
        if (!session || session.state !== "active") return;
        cancelFrame();
        var score = timedOut ? 0 : calculateScore();
        session.scores.push(score);
        session.state = "stepResult";
        renderStepResult(score, !!timedOut);
    }

    function renderStepResult(score, timedOut) {
        var cfg = STAGES[session.stage];
        var grade = score >= 96 ? "ТОЧНО В ЦЕНТР" : score >= 78 ? "ХОРОШО" : score >= 50 ? "НЕПЛОХО" : "ПРОМАХ";
        var nextText = session.stage === 2 ? "Подвести итог" : "Следующий этап →";
        overlay.innerHTML = header() +
            progressBars(session.stage + 1) +
            '<div class="mb-cook-kicker">ЭТАП ' + (session.stage + 1) + ' ЗАВЕРШЁН · ' + cfg.short + '</div>' +
            '<h2 class="mb-cook-title">' + grade + '</h2>' +
            '<div class="mb-cook-score">' + score + '</div>' +
            '<p class="mb-cook-copy">' + scoreLabel(score, timedOut) + '</p>' +
            scene("result", score) +
            '<div class="mb-cook-feedback">Точность этапа: <strong>' + score + '/100</strong>. ' +
                (score >= 96 ? "Так держать!" : session.stage < 2 ? "Впереди ещё один этап, постарайся точнее." : "Это последний этап. Теперь результат определит качество блюда.") + '</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="next">' + nextText + '</button>' +
            costText() +
            footer();
    }

    function getOutcome() {
        var total = session.scores.reduce(function (sum, value) { return sum + value; }, 0);
        var average = Math.round(total / STAGES.length);
        var weakest = Math.min.apply(Math, session.scores);
        if (average >= 88 && weakest >= 72) {
            return {
                id: "perfect_cooked_meat",
                icon: "🥩✨",
                name: "Идеально жареное мясо",
                detail: "Золотистая корочка, сочная середина. Лучший результат!",
                average: average
            };
        }
        if (average >= 45) {
            return {
                id: "cooked_meat",
                icon: "🍖",
                name: "Жареное мясо",
                detail: "Нормальная прожарка. Получилось вполне съедобно.",
                average: average
            };
        }
        return {
            id: "burnt_meat",
            icon: "🥓",
            name: "Подгоревшее мясо",
            detail: "Жар был упущен. В следующий раз следи за сковородой.",
            average: average
        };
    }

    function renderFinal() {
        session.state = "final";
        session.outcome = getOutcome();
        var outcome = session.outcome;
        overlay.innerHTML = header() +
            progressBars(3) +
            '<div class="mb-cook-kicker">ГОТОВКА ЗАВЕРШЕНА</div>' +
            scene("result", outcome.average, outcome.id) +
            '<h2 class="mb-cook-title">Что получилось?</h2>' +
            '<div class="mb-cook-score">' + outcome.average + '</div>' +
            '<div class="mb-cook-outcome"><div class="mb-cook-outcome-icon">' + outcome.icon + '</div><strong>' + outcome.name + '</strong><small>' + outcome.detail + '</small></div>' +
            '<div class="mb-cook-result-list">' +
                '<div class="mb-cook-result-item"><b>' + session.scores[0] + '</b><small>ЖАР</small></div>' +
                '<div class="mb-cook-result-item"><b>' + session.scores[1] + '</b><small>ПЕРЕВОРОТ</small></div>' +
                '<div class="mb-cook-result-item"><b>' + session.scores[2] + '</b><small>СНЯТИЕ</small></div>' +
            '</div>' +
            '<button class="mb-cook-primary" type="button" data-mb-cook-action="collect">🍽️ Забрать блюдо</button>' +
            '<button class="mb-cook-secondary" type="button" data-mb-cook-action="cancel">Отменить и не тратить ресурсы</button>' +
            costText() +
            '<div class="mb-cook-footnote">Мясо и 10⭐ будут списаны только после нажатия «Забрать блюдо».</div>' +
            footer();
    }

    function nextStage() {
        if (!session || session.state !== "stepResult") return;
        session.stage++;
        if (session.stage >= STAGES.length) renderFinal();
        else beginStage();
    }

    function collectResult() {
        if (!session || session.state !== "final" || !session.outcome) return;
        if (typeof window.completeMeatCooking !== "function") {
            var noHandler = overlay.querySelector(".mb-cook-footnote");
            if (noHandler) noHandler.textContent = "Не удалось связаться с инвентарём. Ничего не списано. Закрой окно и попробуй ещё раз.";
            return;
        }
        var success = false;
        try { success = window.completeMeatCooking(session.outcome.id) === true; }
        catch (error) { console.error("[COOKING] Не удалось сохранить блюдо:", error); }
        if (!success) {
            var feedback = overlay.querySelector(".mb-cook-footnote");
            if (feedback) feedback.textContent = "Блюдо не было выдано: проверь наличие сырого мяса, 10⭐ и свободное место в стопке. Ресурсы не списаны.";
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
        else if (action === "strike" && session && session.state === "active") lockStage(false);
        else if (action === "next" && session && session.state === "stepResult") nextStage();
        else if (action === "collect" && session && session.state === "final") collectResult();
    }

    function onKeyDown(event) {
        if (!session || !overlay) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeMiniGame();
            return;
        }
        if ((event.code === "Space" || event.key === "Enter") && !event.repeat) {
            var action = session.state === "active" ? "strike" :
                session.state === "intro" ? "begin" :
                session.state === "stepResult" ? "next" :
                session.state === "final" ? "collect" : "";
            if (action) {
                event.preventDefault();
                var button = overlay.querySelector('[data-mb-cook-action="' + action + '"]');
                if (button && !button.disabled) button.click();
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
// ============================================================
// FPS-FIX v2.1 — фиксированная симуляция 60 Гц и настраиваемый предел кадров
// Лимит кадров не меняет скорость игровых таймеров и механик.
// ============================================================
// ПОДКЛЮЧАТЬ ПЕРВЫМ в index.html, ДО всех остальных скриптов!
// ============================================================

(function() {
    'use strict';

    // ★★★ ЗАЩИТА ОТ ДВОЙНОЙ ЗАГРУЗКИ ★★★
    if (window._fpsFixLoaded) {
        console.warn("[FPS-FIX] Уже загружен, игнорирую повтор.");
        return;
    }
    window._fpsFixLoaded = true;

    // ========== НАСТРОЙКИ ==========
    var TARGET_FPS = 60;                    // Fixed simulation rate; never changes with the display cap.
    var FRAME_TIME = 1000 / TARGET_FPS;     // ~16.67 мс
    var DISPLAY_FPS_LIMIT = 60;             // User-selectable cap for the outer browser-frame loop.
    var DISPLAY_FRAME_TIME = 1000 / DISPLAY_FPS_LIMIT;
    var lastDisplayRafTime = null;
    var displayFrameAccumulator = DISPLAY_FRAME_TIME;
    var MAX_FRAME_TIME = 1000;              // Подхватываем фоновые интервалы без потери всего прошедшего времени
    var MAX_FRAMES_PER_LOOP = 60;           // Ограниченный догон симуляции после фоновой паузы

    // ========== СОХРАНЯЕМ ОРИГИНАЛЬНЫЕ ФУНКЦИИ ==========
    var originalRAF = window.requestAnimationFrame.bind(window);
    var originalCAF = window.cancelAnimationFrame.bind(window);

    // ========== ХРАНИЛИЩЕ CALLBACK'ОВ ==========
    var rafCallbacks = {};      // { id: callback }
    var rafIdCounter = 1;       // Счётчик ID
    var mainLoopId = null;      // ID главного лупа
    var isRunning = false;      // Запущен ли главный луп
    var lastTime = performance.now();
    var accumulator = 0;
    // True only for the final fixed simulation step processed in the current browser frame.
    // Render-heavy loops may use this to simulate every 60 Hz step but draw once per display frame.
    var isLastFixedStep = true;
    var hiddenTimer = null;

    function scheduleMainLoop() {
        if (document.hidden) {
            if (hiddenTimer !== null) clearTimeout(hiddenTimer);
            hiddenTimer = setTimeout(function () {
                hiddenTimer = null;
                mainLoop(performance.now());
            }, 50);
        } else {
            mainLoopId = originalRAF(mainLoop);
        }
    }

    // ========== СТАТИСТИКА ==========
    var stats = {
        framesProcessed: 0,
        lastFPS: 0,
        lastFPSTime: performance.now(),
        frameCount: 0,
        lastRenderedAt: 0
    };

    var lastCountedFrameTimestamp = -Infinity;
    var fpsCounterElement = null;
    var fpsCounterTimer = null;
    var fpsCounterVisible = false;

    function updateFpsCounterText() {
        if (!fpsCounterElement) return;
        if (stats.lastRenderedAt && performance.now() - stats.lastRenderedAt > 1000) {
            stats.lastFPS = 0;
        }
        fpsCounterElement.textContent = "FPS: " + (stats.lastRenderedAt ? Math.round(stats.lastFPS) : 0);
    }

    function ensureFpsCounter() {
        if (fpsCounterElement || !document.body) return fpsCounterElement;
        fpsCounterElement = document.createElement("div");
        fpsCounterElement.id = "mbFpsCounter";
        fpsCounterElement.setAttribute("aria-label", "Текущая частота кадров");
        fpsCounterElement.setAttribute("role", "status");
        fpsCounterElement.style.cssText =
            "position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));" +
            "z-index:2147483647;display:none;padding:6px 9px;border:1px solid rgba(120,220,255,.45);" +
            "border-radius:8px;background:rgba(5,12,22,.82);color:#b9f4ff;" +
            "font:900 12px/1.2 monospace;letter-spacing:.3px;pointer-events:none;" +
            "box-shadow:0 2px 12px rgba(0,0,0,.3);";
        document.body.appendChild(fpsCounterElement);
        return fpsCounterElement;
    }

    function setFpsCounterVisible(visible) {
        fpsCounterVisible = !!visible;
        if (fpsCounterTimer !== null) {
            clearInterval(fpsCounterTimer);
            fpsCounterTimer = null;
        }
        if (!fpsCounterVisible) {
            if (fpsCounterElement) fpsCounterElement.style.display = "none";
            return;
        }
        ensureFpsCounter();
        if (!fpsCounterElement) return;
        fpsCounterElement.style.display = "block";
        updateFpsCounterText();
        fpsCounterTimer = setInterval(updateFpsCounterText, 250);
    }

    function recordRenderedFrame(frameTimestamp) {
        var stamp = Number.isFinite(Number(frameTimestamp)) ? Number(frameTimestamp) : performance.now();
        // One browser paint can include both the fixed-step loop and a direct-render callback.
        if (Math.abs(stamp - lastCountedFrameTimestamp) < 0.5) return;
        lastCountedFrameTimestamp = stamp;
        stats.frameCount++;
        stats.lastRenderedAt = performance.now();
        var now = performance.now();
        var statsElapsed = now - stats.lastFPSTime;
        if (statsElapsed >= 1000) {
            stats.lastFPS = stats.frameCount * 1000 / statsElapsed;
            stats.frameCount = 0;
            stats.lastFPSTime = now;
            if (fpsCounterVisible) updateFpsCounterText();
        }
    }

    // ========== ПРОВЕРКА: ЕСТЬ ЛИ CALLBACK'И? ==========
    function hasCallbacks() {
        for (var id in rafCallbacks) {
            if (rafCallbacks.hasOwnProperty(id)) return true;
        }
        return false;
    }

    // ========== ГЛАВНЫЙ ЛУП ==========
    function mainLoop(currentTime) {
        // Limit browser-frame scheduling without changing the fixed 60 Hz simulation.
        // An accumulator handles fractional refresh ratios (for example 120 FPS on 144 Hz).
        if (!document.hidden) {
            if (lastDisplayRafTime === null) {
                lastDisplayRafTime = currentTime;
                displayFrameAccumulator = DISPLAY_FRAME_TIME;
            } else {
                var displayElapsed = Math.max(0, currentTime - lastDisplayRafTime);
                lastDisplayRafTime = currentTime;
                // Do not build a backlog when the monitor itself refreshes below the selected cap.
                displayFrameAccumulator = Math.min(
                    DISPLAY_FRAME_TIME * 2,
                    displayFrameAccumulator + displayElapsed
                );
            }
            if (displayFrameAccumulator + 0.0001 < DISPLAY_FRAME_TIME) {
                scheduleMainLoop();
                return;
            }
            displayFrameAccumulator = Math.max(0, displayFrameAccumulator - DISPLAY_FRAME_TIME);
        } else {
            lastDisplayRafTime = null;
            displayFrameAccumulator = DISPLAY_FRAME_TIME;
        }

        var deltaTime = currentTime - lastTime;
        lastTime = currentTime;

        // ★ Защита от больших скачков (после переключения таба)
        if (deltaTime > MAX_FRAME_TIME) {
            deltaTime = MAX_FRAME_TIME;
        }
        // ★ Защита от отрицательного deltaTime (редкий баг браузеров)
        if (deltaTime < 0) deltaTime = 0;

        accumulator += deltaTime;

        // ★ Обрабатываем фиксированные кадры
        var framesProcessed = 0;
        // Freeze the count for this browser frame. accumulator is reduced after each step,
        // so recalculating the total inside the loop would mark an early step as final.
        var totalStepsDueThisDisplayFrame = Math.min(
            MAX_FRAMES_PER_LOOP,
            Math.max(1, Math.floor((accumulator + 0.0001) / FRAME_TIME))
        );

        while (accumulator + 0.0001 >= FRAME_TIME && framesProcessed < MAX_FRAMES_PER_LOOP) {
            isLastFixedStep = framesProcessed >= totalStepsDueThisDisplayFrame - 1;
            // Копируем callback'и и очищаем хранилище
            // (чтобы callback'и могли зарегать новый RAF)
            var callbacks = [];
            for (var id in rafCallbacks) {
                if (rafCallbacks.hasOwnProperty(id)) {
                    callbacks.push({ id: id, cb: rafCallbacks[id] });
                }
            }
            rafCallbacks = {};

            // Вызываем все callback'и
            for (var i = 0; i < callbacks.length; i++) {
                try {
                    callbacks[i].cb(currentTime);
                } catch(e) {
                    console.error("[FPS-FIX] Ошибка в callback (id " + callbacks[i].id + "):", e);
                }
            }

            accumulator = Math.max(0, accumulator - FRAME_TIME);
            framesProcessed++;
            stats.framesProcessed++;
        }

        // ★ Если накопилось слишком много — сбрасываем
        if (accumulator > FRAME_TIME * MAX_FRAMES_PER_LOOP) {
            accumulator = FRAME_TIME;
        }

        // Count actual game-render frames, not empty RAF callbacks between fixed 60 Hz steps.
        if (framesProcessed > 0) recordRenderedFrame(currentTime);

        // ★ Если есть ещё callback'и — продолжаем луп
        if (hasCallbacks()) {
            scheduleMainLoop();
        } else {
            // Нет callback'ов — останавливаем луп (экономия батареи)
            isRunning = false;
            mainLoopId = null;
        }
    }

    document.addEventListener("visibilitychange", function () {
        if (!hasCallbacks()) return;
        if (hiddenTimer !== null) { clearTimeout(hiddenTimer); hiddenTimer = null; }
        if (mainLoopId !== null) { originalCAF(mainLoopId); mainLoopId = null; }
        lastTime = performance.now();
        accumulator = 0;
        lastDisplayRafTime = null;
        displayFrameAccumulator = DISPLAY_FRAME_TIME;
        if (document.hidden) scheduleMainLoop();
        else { isRunning = true; mainLoopId = originalRAF(mainLoop); }
    });

    // ========== ПЕРЕОПРЕДЕЛЯЕМ requestAnimationFrame ==========
    window.requestAnimationFrame = function(callback) {
        if (typeof callback !== 'function') {
            console.warn("[FPS-FIX] requestAnimationFrame: callback не функция");
            return -1;
        }

        var id = rafIdCounter++;
        rafCallbacks[id] = callback;

        // Запускаем главный луп если не запущен
        if (!isRunning) {
            isRunning = true;
            lastTime = performance.now();
            accumulator = 0;
            scheduleMainLoop();
        }

        return id;
    };

    // ========== ПЕРЕОПРЕДЕЛЯЕМ cancelAnimationFrame ==========
    window.cancelAnimationFrame = function(id) {
        if (rafCallbacks[id]) {
            delete rafCallbacks[id];
        }
    };

    // ========== НАСТРОЙКИ ЛИМИТА И СЧЁТЧИКА FPS ==========
    window.MBSetFPSLimit = function(value) {
        var nextLimit = Number(value);
        if ([30, 60, 120].indexOf(nextLimit) === -1) nextLimit = 60;
        if (nextLimit !== DISPLAY_FPS_LIMIT) {
            DISPLAY_FPS_LIMIT = nextLimit;
            DISPLAY_FRAME_TIME = 1000 / DISPLAY_FPS_LIMIT;
            lastDisplayRafTime = null;
            displayFrameAccumulator = DISPLAY_FRAME_TIME;
            lastTime = performance.now();
            accumulator = 0;
        }
        return DISPLAY_FPS_LIMIT;
    };
    window.MBGetFPSLimit = function() { return DISPLAY_FPS_LIMIT; };
    window.MBSetFPSCounterVisible = setFpsCounterVisible;
    window.MBRecordRenderedFrame = recordRenderedFrame;

    // ========== DIRECT RAF ДЛЯ ТЯЖЁЛЫХ МОБИЛЬНЫХ БОЁВ ==========
    // This bypasses the fixed-step catch-up queue only for callers that opt in.
    // Ordinary game loops continue using the wrapped requestAnimationFrame below.
    window.MBRequestAnimationFrameDirect = function(callback) {
        if (typeof callback !== "function") return -1;
        return originalRAF(callback);
    };
    window.MBCancelAnimationFrameDirect = function(id) {
        if (id !== null && id !== undefined) originalCAF(id);
    };

    // Read by opt-in loops that need every fixed simulation step but only one paint per browser frame.
    window.MBIsLastFixedStep = function() {
        return isLastFixedStep;
    };

    // ========== ЭКСПОРТ ДЛЯ ОТЛАДКИ ==========
    window.getFPSStats = function() {
        return {
            currentFPS: stats.lastFPS.toFixed(1),
            totalFramesProcessed: stats.framesProcessed,
            activeCallbacks: Object.keys(rafCallbacks).length,
            isRunning: isRunning,
            targetFPS: DISPLAY_FPS_LIMIT,
            simulationFPS: TARGET_FPS
        };
    };

    // ========== ОТЛАДОЧНЫЙ ВЫВОД ==========
    console.log("╔════════════════════════════════════════╗");
    console.log("║  🎯 FPS-FIX v2.0 загружен              ║");
    console.log("║  Целевой FPS: " + TARGET_FPS + "                       ║");
    console.log("║  Статистика: getFPSStats()             ║");
    console.log("╚════════════════════════════════════════╝");

})();

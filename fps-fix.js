// ============================================================
// FPS-FIX v3.0 — фиксированная симуляция 60 Гц и настраиваемый предел кадров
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
    var rafCallbacks = {};
    var hybridCallbacks = {};
    var rafCallbackCount = 0;
    var hybridCallbackIds = [];
    var hybridCallbackCount = 0;
    var hybridCallbacksRunning = false;
    var hybridCallbackMutationDirty = false;
    var rafIdCounter = 1;
    var hybridIdCounter = 1;
    var mainLoopId = null;
    var isRunning = false;
    var lastTime = performance.now();
    var simulationTime = lastTime;
    var accumulator = 0;
    var isLastFixedStep = true;
    var isHybridSimulationStep = false;
    var hybridRenderDeltaScale = 1;
    var hybridRenderAlpha = 1;
    var lastHybridRenderTime = null;
    var lastAcceptedDisplayTime = null;
    var displayIntervalEMA = FRAME_TIME;
    var highRefreshDisplay = false;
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
        var actualFPS = stats.lastRenderedAt ? Math.round(stats.lastFPS) : 0;
        fpsCounterElement.textContent = "FPS: " + actualFPS;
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

    // ========== ПРОВЕРКА И ВЫЗОВ CALLBACK'ОВ ==========
    function hasCallbacks() {
        return rafCallbackCount > 0 || hybridCallbackCount > 0;
    }

    function compactHybridCallbackIds() {
        if (!hybridCallbackMutationDirty || hybridCallbacksRunning) return;
        var writeIndex = 0;
        for (var readIndex = 0; readIndex < hybridCallbackIds.length; readIndex++) {
            var id = hybridCallbackIds[readIndex];
            if (typeof hybridCallbacks[id] === "function") {
                hybridCallbackIds[writeIndex++] = id;
            }
        }
        hybridCallbackIds.length = writeIndex;
        hybridCallbackMutationDirty = false;
    }

    function runHybridCallbacks(timestamp, simulationStep) {
        isHybridSimulationStep = !!simulationStep;
        hybridCallbacksRunning = true;
        // The id list is maintained when loops start/stop. A captured length keeps
        // callbacks added during this pass deferred until the next display frame,
        // matching the previous Object.keys() snapshot without allocating an array.
        var callbackCount = hybridCallbackIds.length;
        for (var i = 0; i < callbackCount; i++) {
            var id = hybridCallbackIds[i];
            var callback = hybridCallbacks[id];
            if (typeof callback !== "function") continue;
            try {
                callback(timestamp);
            } catch (error) {
                console.error("[FPS-FIX] Ошибка hybrid callback (id " + id + "):", error);
            }
        }
        hybridCallbacksRunning = false;
        compactHybridCallbackIds();
        isHybridSimulationStep = false;
    }

    function runLegacyRafCallbacks(timestamp) {
        if (rafCallbackCount <= 0) return false;

        // Drain legacy RAF callbacks only on a rendered frame. New callbacks registered
        // during this pass stay queued for the next rendered frame.
        var callbacksToRun = rafCallbacks;
        rafCallbacks = {};
        rafCallbackCount = 0;

        for (var id in callbacksToRun) {
            if (!Object.prototype.hasOwnProperty.call(callbacksToRun, id)) continue;
            var callback = callbacksToRun[id];
            if (typeof callback !== "function") continue;
            try {
                callback(timestamp);
            } catch (error) {
                console.error("[FPS-FIX] Ошибка в callback (id " + id + "):", error);
            }
        }
        return true;
    }

    // ========== ГЛАВНЫЙ ЛУП ==========
    function mainLoop(currentTime) {
        if (window.__mbDeathCinematicActive === true) {
            // Keep the outer scheduler alive, but do not advance or render gameplay.
            // Reset the clock so resuming cannot cause a large catch-up simulation.
            lastTime = currentTime;
            simulationTime = currentTime;
            accumulator = 0;
            lastHybridRenderTime = null;
            if (hasCallbacks()) {
                scheduleMainLoop();
            } else {
                isRunning = false;
                mainLoopId = null;
            }
            return;
        }

        var shouldRenderThisFrame = false;

        // The native RAF loop keeps simulation ticking at 60 Hz. The selected FPS
        // cap gates only actual paints, never the simulation/update pass.
        if (!document.hidden) {
            if (lastDisplayRafTime === null) {
                lastDisplayRafTime = currentTime;
                displayFrameAccumulator = DISPLAY_FRAME_TIME;
            } else {
                var displayElapsed = Math.max(0, currentTime - lastDisplayRafTime);
                lastDisplayRafTime = currentTime;
                displayFrameAccumulator = Math.min(
                    DISPLAY_FRAME_TIME * 2,
                    displayFrameAccumulator + displayElapsed
                );
            }

            if (displayFrameAccumulator + 0.0001 >= DISPLAY_FRAME_TIME) {
                shouldRenderThisFrame = true;
                displayFrameAccumulator = Math.max(0, displayFrameAccumulator - DISPLAY_FRAME_TIME);

                if (lastAcceptedDisplayTime !== null) {
                    var acceptedElapsed = Math.max(0, currentTime - lastAcceptedDisplayTime);
                    displayIntervalEMA = displayIntervalEMA * 0.75 + acceptedElapsed * 0.25;
                    highRefreshDisplay = DISPLAY_FPS_LIMIT > TARGET_FPS &&
                        displayIntervalEMA < FRAME_TIME * 0.95;
                }
                lastAcceptedDisplayTime = currentTime;

                var paintElapsed = lastHybridRenderTime === null
                    ? FRAME_TIME : Math.max(0, currentTime - lastHybridRenderTime);
                hybridRenderDeltaScale = Math.max(0.25, Math.min(MAX_FRAMES_PER_LOOP, paintElapsed / FRAME_TIME));
                hybridRenderAlpha = 1;
                lastHybridRenderTime = currentTime;
            }
        } else {
            lastDisplayRafTime = null;
            lastAcceptedDisplayTime = null;
            displayIntervalEMA = FRAME_TIME;
            highRefreshDisplay = false;
            displayFrameAccumulator = DISPLAY_FRAME_TIME;
            lastHybridRenderTime = null;
        }

        // Fixed-step simulation advances on every native RAF, including frames
        // on which drawing is skipped by the 30 FPS cap.
        var deltaTime = currentTime - lastTime;
        lastTime = currentTime;
        if (deltaTime > MAX_FRAME_TIME) deltaTime = MAX_FRAME_TIME;
        if (deltaTime < 0) deltaTime = 0;
        accumulator += deltaTime;

        var framesProcessed = 0;
        var totalStepsDueThisFrame = Math.min(
            MAX_FRAMES_PER_LOOP,
            Math.floor((accumulator + 0.0001) / FRAME_TIME)
        );

        while (accumulator + 0.0001 >= FRAME_TIME && framesProcessed < MAX_FRAMES_PER_LOOP) {
            // Hybrid callbacks update gameplay on every fixed step, but draw only
            // on the final fixed step when the selected display frame is due.
            isLastFixedStep = shouldRenderThisFrame &&
                framesProcessed >= totalStepsDueThisFrame - 1;

            simulationTime += FRAME_TIME;
            var stepTimestamp = simulationTime;

            if (isLastFixedStep) runLegacyRafCallbacks(currentTime);
            if (hybridCallbackCount > 0) runHybridCallbacks(stepTimestamp, true);

            accumulator = Math.max(0, accumulator - FRAME_TIME);
            framesProcessed++;
            stats.framesProcessed++;
        }

        // On high-refresh displays a paint slot can occasionally land between
        // simulation ticks. Keep this render-only path for interpolation.
        if (shouldRenderThisFrame && framesProcessed === 0) {
            isLastFixedStep = true;
            runLegacyRafCallbacks(currentTime);
            if (hybridCallbackCount > 0) runHybridCallbacks(currentTime, false);
        }

        if (accumulator > FRAME_TIME * MAX_FRAMES_PER_LOOP) accumulator = FRAME_TIME;

        if (shouldRenderThisFrame) recordRenderedFrame(currentTime);

        if (hasCallbacks()) {
            scheduleMainLoop();
        } else {
            isRunning = false;
            mainLoopId = null;
        }
    }

    document.addEventListener("visibilitychange", function () {
        if (!hasCallbacks()) return;
        if (hiddenTimer !== null) { clearTimeout(hiddenTimer); hiddenTimer = null; }
        if (mainLoopId !== null) { originalCAF(mainLoopId); mainLoopId = null; }
        lastTime = performance.now();
        simulationTime = lastTime;
        accumulator = 0;
        lastHybridRenderTime = null;
        lastDisplayRafTime = null;
        lastAcceptedDisplayTime = null;
        displayIntervalEMA = FRAME_TIME;
        highRefreshDisplay = false;
        hybridRenderAlpha = 1;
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
        rafCallbackCount++;

        // Запускаем главный луп если не запущен
        if (!isRunning) {
            isRunning = true;
            lastTime = performance.now();
            simulationTime = lastTime;
            accumulator = 0;
            lastDisplayRafTime = null;
            lastAcceptedDisplayTime = null;
            lastHybridRenderTime = null;
            displayFrameAccumulator = DISPLAY_FRAME_TIME;
            scheduleMainLoop();
        }

        return id;
    };

    // Opt-in hybrid loop: fixed 60 Hz simulation plus display-rate rendering.
    window.MBStartHybridLoop = function(callback) {
        if (typeof callback !== "function") return -1;
        var id = hybridIdCounter++;
        hybridCallbacks[id] = callback;
        hybridCallbackIds.push(id);
        hybridCallbackCount++;
        if (!isRunning) {
            isRunning = true;
            lastTime = performance.now();
            simulationTime = lastTime;
            accumulator = 0;
            lastDisplayRafTime = null;
            lastAcceptedDisplayTime = null;
            lastHybridRenderTime = null;
            displayFrameAccumulator = DISPLAY_FRAME_TIME;
            scheduleMainLoop();
        }
        return id;
    };
    window.MBStopHybridLoop = function(id) {
        if (id === null || id === undefined || typeof hybridCallbacks[id] !== "function") return;
        delete hybridCallbacks[id];
        hybridCallbackCount = Math.max(0, hybridCallbackCount - 1);
        hybridCallbackMutationDirty = true;
        compactHybridCallbackIds();
    };

    // ========== ПЕРЕОПРЕДЕЛЯЕМ cancelAnimationFrame ==========
    window.cancelAnimationFrame = function(id) {
        if (typeof rafCallbacks[id] === "function") {
            delete rafCallbacks[id];
            rafCallbackCount = Math.max(0, rafCallbackCount - 1);
        }
    };

    // ========== НАСТРОЙКИ ЛИМИТА И СЧЁТЧИКА FPS ==========
    window.MBSetFPSLimit = function(value) {
        var nextLimit = Number(value);
        if ([30, 60].indexOf(nextLimit) === -1) nextLimit = 60;
        if (nextLimit !== DISPLAY_FPS_LIMIT) {
            DISPLAY_FPS_LIMIT = nextLimit;
            DISPLAY_FRAME_TIME = 1000 / DISPLAY_FPS_LIMIT;
            lastDisplayRafTime = null;
            lastAcceptedDisplayTime = null;
            displayIntervalEMA = FRAME_TIME;
            highRefreshDisplay = false;
            hybridRenderAlpha = 1;
            displayFrameAccumulator = DISPLAY_FRAME_TIME;
            lastTime = performance.now();
            simulationTime = lastTime;
            accumulator = 0;
            lastHybridRenderTime = null;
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

    window.MBIsHybridSimulationStep = function() {
        return isHybridSimulationStep;
    };
    window.MBGetHybridRenderDeltaScale = function() {
        return hybridRenderDeltaScale;
    };
    window.MBGetHybridInterpolationAlpha = function() {
        return hybridRenderAlpha;
    };

    // ========== ЭКСПОРТ ДЛЯ ОТЛАДКИ ==========
    window.getFPSStats = function() {
        return {
            currentFPS: stats.lastFPS.toFixed(1),
            totalFramesProcessed: stats.framesProcessed,
            activeCallbacks: rafCallbackCount + hybridCallbackCount,
            isRunning: isRunning,
            targetFPS: DISPLAY_FPS_LIMIT,
            simulationFPS: TARGET_FPS
        };
    };

    // ========== ОТЛАДОЧНЫЙ ВЫВОД ==========
    console.log("╔════════════════════════════════════════╗");
    console.log("║  🎯 FPS-FIX v3.0 загружен              ║");
    console.log("║  Целевой FPS: " + TARGET_FPS + "                       ║");
    console.log("║  Статистика: getFPSStats()             ║");
    console.log("╚════════════════════════════════════════╝");

})();

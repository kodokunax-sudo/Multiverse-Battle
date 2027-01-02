"use strict";

self.addEventListener("install", function (event) {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
    event.waitUntil(self.clients.claim());
});


var MB_IMAGE_CACHE_NAME = "mb-image-assets-v1";
var MB_LEGACY_ASSET_CACHE_NAME = "mv-music-v1";
var MB_IMAGE_CACHE_TTL_MS = 60 * 60 * 1000;
var MB_IMAGE_REFRESH_COOLDOWN_MS = 30 * 60 * 1000;

function mbIsCacheableImageRequest(request) {
    if (!request || request.method !== "GET") return false;
    try {
        var url = new URL(request.url);
        if (url.origin !== self.location.origin) return false;
        return request.destination === "image" ||
            /\.(?:png|jpe?g|gif|webp|svg|avif|ico)$/i.test(url.pathname);
    } catch (_error) {
        return false;
    }
}

function mbImageResponseWithMetadata(response, cachedAt, refreshAttemptAt) {
    var headers = new Headers(response.headers);
    headers.set("X-MB-Image-Cached-At", String(cachedAt || Date.now()));
    headers.set("X-MB-Image-Refresh-Attempt", String(refreshAttemptAt || 0));
    return new Response(response.clone().body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers
    });
}

async function mbStoreImageResponse(cache, request, response) {
    if (!response || !response.ok || response.type === "opaque") return;
    var stored = mbImageResponseWithMetadata(response, Date.now(), 0);
    await cache.put(request, stored);
}

async function mbRefreshImageInBackground(cache, request, cachedResponse, cachedAt) {
    var attemptedAt = Date.now();
    try {
        // Remember the attempt before touching the network. A failed connection
        // must not cause every render of the same image to retry immediately.
        var marked = mbImageResponseWithMetadata(cachedResponse, cachedAt, attemptedAt);
        await cache.put(request, marked);
    } catch (_cacheError) {}

    try {
        var response = await fetch(request, { cache: "no-cache" });
        if (response && response.ok && response.type !== "opaque") {
            await mbStoreImageResponse(cache, request, response);
        }
    } catch (_networkError) {
        // Keep serving the last good local copy while offline or on a weak link.
    }
}

async function mbHandleImageFetch(event) {
    var request = event.request;
    var imageCache = await caches.open(MB_IMAGE_CACHE_NAME);
    var cached = await imageCache.match(request, { ignoreSearch: true });

    if (cached) {
        var cachedAt = Number(cached.headers.get("X-MB-Image-Cached-At")) || 0;
        var lastAttemptAt = Number(cached.headers.get("X-MB-Image-Refresh-Attempt")) || 0;
        var now = Date.now();
        var stale = !cachedAt || now - cachedAt >= MB_IMAGE_CACHE_TTL_MS;
        var canRefresh = now - lastAttemptAt >= MB_IMAGE_REFRESH_COOLDOWN_MS;

        if (stale && canRefresh) {
            try {
                event.waitUntil(mbRefreshImageInBackground(imageCache, request, cached, cachedAt || now));
            } catch (_waitError) {}
        } else if (!cachedAt) {
            try {
                var stamped = mbImageResponseWithMetadata(cached, now, 0);
                await imageCache.put(request, stamped.clone());
                cached = stamped;
            } catch (_stampError) {}
        }
        // Cache-first: image display never waits for a network refresh.
        return cached;
    }

    // Migrate image bytes already downloaded by the loading screen. These
    // are the files the old loader kept in Cache API, but ordinary <img> tags
    // could not read from that cache by themselves.
    try {
        var legacyCache = await caches.open(MB_LEGACY_ASSET_CACHE_NAME);
        var legacyImage = await legacyCache.match(request, { ignoreSearch: true });
        if (legacyImage && legacyImage.ok) {
            var migrated = mbImageResponseWithMetadata(legacyImage, Date.now(), 0);
            await imageCache.put(request, migrated.clone());
            return migrated;
        }
    } catch (_legacyError) {}

    // First visit to an image: fetch it once and save the successful response.
    var networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && networkResponse.type !== "opaque") {
        try {
            await mbStoreImageResponse(imageCache, request, networkResponse.clone());
        } catch (_saveError) {}
    }
    return networkResponse;
}

var MB_AUDIO_EXTENSIONS = /\.(?:mp3|wav|ogg|oga|m4a|aac|flac|opus|aiff?|wma|mp4|webm)$/i;

function mbIsCacheableAudioRequest(request) {
    if (!request || request.method !== "GET") return false;
    try {
        var url = new URL(request.url);
        return url.origin === self.location.origin && MB_AUDIO_EXTENSIONS.test(url.pathname);
    } catch (_error) {
        return false;
    }
}

async function mbAudioResponseForRequest(response, request) {
    var range = request.headers.get("Range");
    if (!range) return response;

    var blob = await response.clone().blob();
    var match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
    if (!match || !blob.size) {
        return new Response(null, {
            status: 416,
            headers: { "Content-Range": "bytes */" + blob.size }
        });
    }

    var start;
    var end;
    if (match[1] === "") {
        var suffixLength = Number(match[2]);
        start = suffixLength ? Math.max(0, blob.size - suffixLength) : blob.size;
        end = blob.size - 1;
    } else {
        start = Number(match[1]);
        end = match[2] === "" ? blob.size - 1 : Math.min(blob.size - 1, Number(match[2]));
    }

    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
        start < 0 || start >= blob.size || end < start) {
        return new Response(null, {
            status: 416,
            headers: { "Content-Range": "bytes */" + blob.size }
        });
    }

    var headers = new Headers(response.headers);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Content-Range", "bytes " + start + "-" + end + "/" + blob.size);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(blob.slice(start, end + 1), {
        status: 206,
        statusText: "Partial Content",
        headers: headers
    });
}

async function mbHandleAudioFetch(event) {
    var cache = await caches.open(MB_LEGACY_ASSET_CACHE_NAME);
    var request = event.request;
    var cached = await cache.match(request);

    if (!cached) {
        var requestUrl = new URL(request.url);
        if (!requestUrl.searchParams.has("mbrev")) {
            cached = await cache.match(request, { ignoreSearch: true });
        }
    }

    if (cached && cached.ok) return mbAudioResponseForRequest(cached, request);

    var networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && networkResponse.status === 200 &&
        networkResponse.type !== "opaque" && !request.headers.has("Range")) {
        try { await cache.put(request, networkResponse.clone()); } catch (_cacheError) {}
    }
    return networkResponse;
}

self.addEventListener("fetch", function (event) {
    if (mbIsCacheableAudioRequest(event.request)) {
        event.respondWith(mbHandleAudioFetch(event).catch(async function () {
            try {
                var cache = await caches.open(MB_LEGACY_ASSET_CACHE_NAME);
                var cached = await cache.match(event.request, { ignoreSearch: true });
                if (cached) return mbAudioResponseForRequest(cached, event.request);
            } catch (_fallbackError) {}
            return Response.error();
        }));
        return;
    }

    if (!mbIsCacheableImageRequest(event.request)) return;
    event.respondWith(mbHandleImageFetch(event).catch(async function () {
        // Last-chance offline fallback if opening a cache or the first lookup failed.
        try {
            var imageCache = await caches.open(MB_IMAGE_CACHE_NAME);
            var cached = await imageCache.match(event.request, { ignoreSearch: true });
            if (cached) return cached;
            var legacyCache = await caches.open(MB_LEGACY_ASSET_CACHE_NAME);
            var legacy = await legacyCache.match(event.request, { ignoreSearch: true });
            if (legacy) return legacy;
        } catch (_fallbackError) {}
        return Response.error();
    }));
});

self.addEventListener("message", function (event) {
    var message = event.data;
    if (!message ||
        (message.type !== "MB_FINAL_CLOUD_SAVE" && message.type !== "MB_BACKGROUND_CLOUD_SAVE") ||
        !message.payload) return;

    var isFinalSave = message.type === "MB_FINAL_CLOUD_SAVE";
    var resultMessageType = isFinalSave
        ? "MB_FINAL_CLOUD_SAVE_RESULT"
        : "MB_BACKGROUND_CLOUD_SAVE_RESULT";
    var payload = message.payload;
    var task = (async function () {
        var baseUrl = String(payload.url || "").replace(/\/+$/, "");
        var accessToken = payload.accessToken;
        var anonKey = payload.anonKey;
        var sessionId = payload.sessionId;
        var expectedUpdatedAt = payload.expectedUpdatedAt;
        var slotIndex = Number(payload.slotIndex);
        var saveData = payload.saveData;

        if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(baseUrl) ||
            typeof accessToken !== "string" || !accessToken ||
            typeof anonKey !== "string" || !anonKey ||
            typeof sessionId !== "string" || !sessionId ||
            (isFinalSave && expectedUpdatedAt != null &&
                (typeof expectedUpdatedAt !== "string" || !expectedUpdatedAt)) ||
            !Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > 4 ||
            !saveData || typeof saveData !== "object" || Array.isArray(saveData) ||
            !Array.isArray(saveData.myCards)) {
            throw new Error("invalid_cloud_lifecycle_save_payload");
        }

        var endpoint = isFinalSave
            ? "write_player_cloud_save_and_release_session"
            : "write_player_cloud_save_latest";
        var body = isFinalSave
            ? {
                p_save_data: saveData,
                p_expected_updated_at: expectedUpdatedAt == null ? null : expectedUpdatedAt,
                p_session_id: sessionId,
                p_slot_index: slotIndex
            }
            : {
                p_save_data: saveData,
                p_session_id: sessionId,
                p_slot_index: slotIndex
            };

        var response = await fetch(baseUrl + "/rest/v1/rpc/" + endpoint, {
            method: "POST",
            headers: {
                "apikey": anonKey,
                "Authorization": "Bearer " + accessToken,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            var responseText = await response.text();
            throw new Error("cloud_lifecycle_save_http_" + response.status + ": " + responseText.slice(0, 300));
        }

        var result = null;
        try { result = await response.json(); } catch (_jsonError) {}
        var clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        clients.forEach(function (client) {
            client.postMessage({
                type: resultMessageType,
                success: true,
                slotIndex: slotIndex,
                userId: payload.userId || null,
                fingerprint: payload.fingerprint || null,
                result: result
            });
        });
    })().catch(async function (error) {
        console.warn("[MB cloud worker] " + (isFinalSave ? "Final" : "Background") +
            " save failed:", error && error.message ? error.message : error);

        // Only a true page exit releases the account lease. A background save
        // must leave the session alive so the player can return to the game.
        if (isFinalSave) {
            try {
                var baseUrl = String(payload.url || "").replace(/\/+$/, "");
                if (/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(baseUrl) &&
                    payload.anonKey && payload.accessToken && payload.sessionId) {
                    await fetch(baseUrl + "/rest/v1/rpc/mb_release_active_account_session", {
                        method: "POST",
                        headers: {
                            "apikey": payload.anonKey,
                            "Authorization": "Bearer " + payload.accessToken,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ p_session_id: payload.sessionId })
                    });
                }
            } catch (_releaseError) {}
        }

        var clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        clients.forEach(function (client) {
            client.postMessage({
                type: resultMessageType,
                success: false,
                slotIndex: Number(payload.slotIndex),
                userId: payload.userId || null,
                fingerprint: payload.fingerprint || null,
                error: String(error && error.message ? error.message : error)
            });
        });
    });

    event.waitUntil(task);
});

"use strict";

self.addEventListener("install", function (event) {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("message", function (event) {
    var message = event.data;
    if (!message || message.type !== "MB_FINAL_CLOUD_SAVE" || !message.payload) return;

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
            typeof expectedUpdatedAt !== "string" || !expectedUpdatedAt ||
            !Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > 4 ||
            !saveData || typeof saveData !== "object" || Array.isArray(saveData) ||
            !Array.isArray(saveData.myCards)) {
            throw new Error("invalid_final_cloud_save_payload");
        }

        var response = await fetch(baseUrl + "/rest/v1/rpc/write_player_cloud_save_and_release_session", {
            method: "POST",
            headers: {
                "apikey": anonKey,
                "Authorization": "Bearer " + accessToken,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                p_save_data: saveData,
                p_expected_updated_at: expectedUpdatedAt,
                p_session_id: sessionId,
                p_slot_index: slotIndex
            })
        });

        if (!response.ok) {
            var responseText = await response.text();
            throw new Error("final_cloud_save_http_" + response.status + ": " + responseText.slice(0, 300));
        }

        var clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        clients.forEach(function (client) {
            client.postMessage({
                type: "MB_FINAL_CLOUD_SAVE_RESULT",
                success: true,
                slotIndex: slotIndex
            });
        });
    })().catch(async function (error) {
        console.warn("[MB cloud worker] Final save failed:", error && error.message ? error.message : error);
        // A failed save must not leave the account lease stuck. The local
        // browser save remains available for the next reconciliation attempt.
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
        var clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        clients.forEach(function (client) {
            client.postMessage({
                type: "MB_FINAL_CLOUD_SAVE_RESULT",
                success: false,
                error: String(error && error.message ? error.message : error)
            });
        });
    });

    event.waitUntil(task);
});

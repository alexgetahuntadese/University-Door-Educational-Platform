import test from "node:test";
import assert from "node:assert/strict";
import { RoomDurableObject } from "../cloudflare/worker.js";

test("selected duration starts with the exam and ends the room when elapsed", async () => {
  const values = new Map();
  const storage = {
    get: async (key) => values.get(key),
    put: async (key, value) => values.set(key, value),
    setAlarm: async () => {},
    delete: async (key) => values.delete(key),
  };
  const room = new RoomDurableObject({ storage });
  const call = (path, body) => room.fetch(new Request("https://room.internal" + path, {
    method: body ? "POST" : "GET",
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  await call("/create", {
    session: { id: "s", status: "waiting", duration_minutes: 30 },
    participant: { id: "host", is_host: true, score: 0, joined_at: "2026-01-01" },
    expiresAt: Date.now() + 86400000,
  });
  const started = await (await call("/start", { participantId: "host" })).json();
  const remaining = Date.parse(started.session.exam_ends_at) - Date.now();
  assert.ok(remaining > 1790000 && remaining <= 1800000);
  values.get("room").session.exam_ends_at = new Date(Date.now() - 1000).toISOString();
  const state = await (await call("/room")).json();
  assert.equal(state.session.status, "completed");
  const answer = await call("/answers", { participantId: "host", questionIndex: 0 });
  assert.equal(answer.status, 409);
});

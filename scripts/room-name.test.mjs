import test from "node:test";
import assert from "node:assert/strict";
import worker, { RoomDurableObject } from "../cloudflare/worker.js";

test("room creation and joining count spaces toward the 20-character limit", async () => {
  const values = new Map();
  const room = new RoomDurableObject({ storage: {
    get: async (key) => values.get(key),
    put: async (key, value) => values.set(key, value),
    setAlarm: async () => {},
  } });
  const env = { ROOMS: { idFromName: (code) => code,
    get: () => ({ fetch: (input, init) => room.fetch(new Request(input, init)) }) } };
  const post = (path, body) => worker.fetch(new Request("https://example.com/api/rooms" + path, {
    method: "POST", body: JSON.stringify(body),
  }), env);
  const setup = { grade: "12", subject: "Mathematics", sessionCode: "ABCDEF",
    answerKeys: [{ question: "Q?", correctAnswer: "A", options: ["A", "B"] }] };
  assert.equal((await post("", { ...setup, hostName: "1234567890 1234567890" })).status, 400);
  assert.equal((await post("", { ...setup, hostName: "123456789 1234567890" })).status, 200);
  assert.equal((await post("/ABCDEF/join", { playerName: "1234567890 1234567890" })).status, 400);
  assert.equal((await post("/ABCDEF/join", { playerName: "123456789 1234567890" })).status, 200);
  assert.equal((await post("/ABCDEF/join", { playerName: "Alexander Getahun" })).status, 200);
});

import test from "node:test";
import assert from "node:assert/strict";
import { RoomDurableObject } from "../cloudflare/worker.js";

test("room retains the exact selected questions for every participant", async () => {
  const values = new Map();
  const room = new RoomDurableObject({ storage: {
    get: async (key) => values.get(key),
    put: async (key, value) => values.set(key, value),
    setAlarm: async () => {},
  } });
  const questions = [{ question: "Which number is even?", options: ["3", "4"], correctAnswer: "4", source: "predicted" }];
  await room.fetch(new Request("https://room.internal/create", {
    method: "POST", body: JSON.stringify({
      session: { id: "s", status: "waiting", question_source: "mixed" },
      participant: { id: "host", score: 0 }, answerKeys: questions, expiresAt: Date.now() + 86400000,
    }),
  }));
  const state = await (await room.fetch(new Request("https://room.internal/room"))).json();
  assert.deepEqual(state.questions, questions);
});

test("shared rooms migrate to individual progress without moving other players", async () => {
  const values = new Map();
  const storage = {
    get: async (key) => values.get(key),
    put: async (key, value) => values.set(key, value),
    setAlarm: async () => {},
  };
  const room = new RoomDurableObject({ storage });
  const call = (path, body) => room.fetch(new Request("https://room.internal" + path, {
    method: body ? "POST" : "GET",
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  await call("/create", {
    session: { id: "s", status: "waiting", self_paced: false, current_question_index: 0 },
    participant: { id: "host", is_host: true, score: 0, question_index: 0, joined_at: "2026-01-01" },
    answerKeys: [{ question: "One?", correctAnswer: "A" }, { question: "Two?", correctAnswer: "B" }],
    expiresAt: Date.now() + 86400000,
  });
  const guest = (await (await call("/join", { playerName: "Guest" })).json()).participant;
  await call("/start", { participantId: "host" });
  const state = await (await call("/room")).json();
  assert.equal(state.session.self_paced, true);
  await call("/answers", { participantId: "host", questionIndex: 0, questionText: "One?", selectedAnswer: "A" });
  await call("/answers", { participantId: "host", questionIndex: 1, questionText: "Two?", selectedAnswer: "B" });
  const after = await (await call("/room")).json();
  assert.equal(after.session.status, "in_progress");
  assert.equal(after.participants.find(p => p.id === "host").question_index, 2);
  assert.equal(after.participants.find(p => p.id === guest.id).question_index, 0);
  const response = await call("/answers", { participantId: guest.id, questionIndex: 0, questionText: "One?", selectedAnswer: "A" });
  assert.equal(response.status, 200);
});

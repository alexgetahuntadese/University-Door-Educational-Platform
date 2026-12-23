import test from "node:test";
import assert from "node:assert/strict";
import { RoomDurableObject } from "../cloudflare/worker.js";

test("finishing as host leaves the other participant's exam open", async () => {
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
    session: { id: "s", status: "waiting", self_paced: true, current_question_index: 0 },
    participant: { id: "host", is_host: true, score: 0, question_index: 0 },
    answerKeys: [{ question: "One?", correctAnswer: "A" }, { question: "Two?", correctAnswer: "B" }],
    expiresAt: Date.now() + 86400000,
  });
  const joined = await (await call("/join", { playerName: "Guest" })).json();
  await call("/start", { participantId: "host" });
  const finished = await (await call("/end", { participantId: "host", questionCount: 2 })).json();
  assert.equal(finished.session.status, "in_progress");
  const guestId = joined.participant.id;
  for (const [questionIndex, questionText, selectedAnswer] of [[0, "One?", "A"], [1, "Two?", "B"]]) {
    const answer = await call("/answers", { participantId: guestId, questionIndex, questionText, selectedAnswer });
    assert.equal(answer.status, 200);
  }
  const state = await (await call("/room")).json();
  assert.equal(state.session.status, "completed");
  assert.equal(state.participants.find(p => p.id === guestId).score, 20);
});

const CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_LIFETIME_MS = 24 * 60 * 60 * 1000;

const json = (body, status = 200, request) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": request?.headers.get("origin") ?? "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "origin",
  },
});

const makeCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (byte) => CODE_CHARACTERS[byte % CODE_CHARACTERS.length]).join("");
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": request.headers.get("origin") ?? "*",
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        "vary": "origin",
      },
    });
    if (url.pathname !== "/api/rooms" && !url.pathname.startsWith("/api/rooms/")) {
      return json({ error: "Not found." }, 404, request);
    }

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      const input = await request.json().catch(() => null);
      if (!validRoomSetup(input)) {
        return json({ error: "Enter a name of up to 10 characters, a grade, and a subject to create a room." }, 400, request);
      }

      const requestedCode = input.sessionCode?.toUpperCase();
      const codes = requestedCode ? [requestedCode] : Array.from({ length: 8 }, makeCode);
      for (const code of codes) {
        const sessionId = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const session = {
          id: sessionId,
          session_code: code,
          host_name: input.hostName.trim(),
          status: "waiting",
          grade: String(input.grade),
          subject: input.subject.trim(),
          chapter_id: String(input.chapterId ?? "all").slice(0, 80),
          difficulty: String(input.difficulty ?? "all").toLowerCase(),
          ...(input.questionSource && { question_source: input.questionSource }),
          current_question_index: 0,
          self_paced: input.selfPaced === true,
          duration_minutes: input.durationMinutes ?? 0,
          created_at: createdAt,
        };
        const participant = {
          id: crypto.randomUUID(), session_id: sessionId,
          player_name: input.hostName.trim(), score: 0, is_host: true, joined_at: createdAt, question_index: 0,
        };
        const room = env.ROOMS.get(env.ROOMS.idFromName(code));
        const result = await room.fetch("https://room.internal/create", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ session, participant, answerKeys: input.answerKeys, expiresAt: Date.now() + ROOM_LIFETIME_MS }),
        });
        if (result.status !== 409 || requestedCode) return withCors(result, request);
      }
      return json({ error: "Could not reserve a room code. Please try again." }, 503, request);
    }

    const match = url.pathname.match(/^\/api\/rooms\/([A-HJ-NP-Z2-9]{6})(?:\/(join|start|next|end|answers))?$/i);
    if (!match) return json({ error: "Room not found." }, 404, request);
    const code = match[1].toUpperCase();
    const action = match[2] ?? "room";
    if ((action === "room" && request.method !== "GET") || (action !== "room" && request.method !== "POST")) {
      return json({ error: "Method not allowed." }, 405, request);
    }
    const room = env.ROOMS.get(env.ROOMS.idFromName(code));
    const body = request.method === "POST" ? await request.text() : undefined;
    const result = await room.fetch(`https://room.internal/${action}`, {
      method: request.method,
      headers: { "content-type": "application/json" },
      body,
    });
    return withCors(result, request);
  },
};

export class RoomDurableObject {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    let room = await this.state.storage.get("room");
    if (room?.expiresAt && room.expiresAt <= Date.now()) {
      await this.state.storage.delete("room");
      room = undefined;
    } else if (room && !room.expiresAt) {
      room.expiresAt = Date.now() + ROOM_LIFETIME_MS;
      await this.state.storage.put("room", room);
      await this.state.storage.setAlarm(room.expiresAt);
    }
    if (room?.session.status === "in_progress" && room.session.exam_ends_at &&
        Date.now() >= Date.parse(room.session.exam_ends_at)) {
      room.session.status = "completed";
      await this.state.storage.put("room", room);
    }
    const input = request.method === "POST" ? await request.json().catch(() => null) : null;

    if (path === "/create" && request.method === "POST") {
      if (room) return json({ error: "Room code collision." }, 409);
      await this.state.storage.put("room", {
        session: input.session,
        participants: [input.participant],
        answers: [],
        ...(Array.isArray(input.answerKeys) && { answerKeys: input.answerKeys }),
        expiresAt: input.expiresAt,
      });
      await this.state.storage.setAlarm(input.expiresAt);
      return json({ session: input.session, participant: input.participant });
    }
    if (!room) return json({ error: "Room not found. Check the code and try again." }, 404);

    if (path === "/room" && request.method === "GET") {
      if (room.session.status === "in_progress" && !room.session.self_paced && Array.isArray(room.answerKeys)) {
        room.session.self_paced = true;
        for (const player of room.participants) {
          let index = 0;
          while (index < room.answerKeys.length && room.answers.some((answer) =>
            answer.participant_id === player.id && answer.question_index === index)) index += 1;
          player.question_index = index;
        }
        await this.state.storage.put("room", room);
      }
      room.participants.sort((a, b) => b.score - a.score || a.joined_at.localeCompare(b.joined_at));
      const questions = Array.isArray(room.answerKeys) && room.answerKeys.every((q) => Array.isArray(q.options))
        ? room.answerKeys : undefined;
      return json({ session: room.session, participants: room.participants, questions });
    }

    if (path === "/join" && request.method === "POST") {
      if (room.session.status !== "waiting") return json({ error: "This exam has already started." }, 409);
      if (!validName(input?.playerName)) return json({ error: "Enter a name of up to 10 characters to join." }, 400);
      if (room.participants.length >= 200) return json({ error: "This room is full." }, 409);
      const participant = {
        id: crypto.randomUUID(), session_id: room.session.id,
        player_name: input.playerName.trim(), score: 0, is_host: false, question_index: 0,
        joined_at: new Date().toISOString(),
      };
      room.participants.push(participant);
      await this.state.storage.put("room", room);
      return json({ session: room.session, participant });
    }

    if (["/start", "/next", "/end"].includes(path)) {
      if (!isHost(room, input?.participantId)) return json({ error: "Only the host can control this exam." }, 403);
      if (path === "/start") {
        if (room.session.status !== "waiting") return json({ error: "This exam has already started." }, 409);
        room.session.status = "in_progress";
        room.session.current_question_index = 0;
        if (room.session.duration_minutes) {
          room.session.exam_ends_at = new Date(Date.now() + room.session.duration_minutes * 60_000).toISOString();
        }
      } else if (path === "/next") {
        if (room.session.status !== "in_progress") return json({ error: "This exam is not in progress." }, 409);
        if (Number(input.currentIndex) !== room.session.current_question_index) return json({ error: "The question has already changed." }, 409);
        room.session.current_question_index += 1;
      } else {
        if (room.session.status !== "in_progress") return json({ error: "This exam is not in progress." }, 409);
        const count = Array.isArray(room.answerKeys) ? room.answerKeys.length : Number(input?.questionCount);
        if (!Number.isInteger(count) || count < 1 || count > 10) return json({ error: "Question count is unavailable." }, 400);
        if (!room.session.self_paced) {
          const current = room.session.current_question_index ?? 0;
          for (const player of room.participants) {
            const answered = room.answers.some((answer) => answer.participant_id === player.id && answer.question_index === current);
            player.question_index = Math.min(count, current + (answered ? 1 : 0));
          }
          room.session.self_paced = true;
        }
        room.session.question_count = count;
        const host = room.participants.find((player) => player.id === input.participantId);
        host.question_index = count;
        if (room.participants.every((player) => (player.question_index ?? 0) >= count)) {
          room.session.status = "completed";
        }
      }
      await this.state.storage.put("room", room);
      return json({ session: room.session });
    }

    if (path === "/answers" && request.method === "POST") {
      const participant = room.participants.find((item) => item.id === input?.participantId);
      if (!participant) return json({ error: "Participant not found." }, 404);
      const questionIndex = room.session.self_paced ? Number(input.questionIndex) : room.session.current_question_index;
      if (room.session.status !== "in_progress" || !Number.isInteger(questionIndex) ||
          questionIndex < 0 || Number(input.questionIndex) !== questionIndex ||
          (room.session.self_paced && questionIndex !== (participant.question_index ?? 0))) {
        return json({ error: "That question is no longer active." }, 409);
      }
      const duplicate = room.answers.some((answer) =>
        answer.participant_id === participant.id && answer.question_index === questionIndex,
      );
      if (duplicate) return json({ accepted: true, duplicate: true });
      const questionText = typeof input?.questionText === "string" ? input.questionText.slice(0, 2000) : "";
      let correct;
      if (Array.isArray(room.answerKeys)) {
        const answerKey = room.answerKeys[questionIndex];
        if (!answerKey || answerKey.question !== questionText) {
          return json({ error: "This question does not belong to the room. Refresh the exam and try again." }, 400);
        }
        correct = input.selectedAnswer === answerKey.correctAnswer;
      } else {
        // Existing rooms keep working until their 24-hour expiry after this Worker update.
        correct = input.isCorrect === true;
      }
      room.answers.push({
        id: crypto.randomUUID(), session_id: room.session.id, participant_id: participant.id,
        question_index: questionIndex,
        selected_answer: String(input.selectedAnswer ?? "").slice(0, 500),
        is_correct: correct, answered_at: new Date().toISOString(),
      });
      if (correct) participant.score += 10;
      if (room.session.self_paced) {
        const count = Array.isArray(room.answerKeys) ? room.answerKeys.length : Number(room.session.question_count ?? 0);
        let next = questionIndex + 1;
        while (next < count && room.answers.some((answer) => answer.participant_id === participant.id && answer.question_index === next)) next += 1;
        participant.question_index = next;
        if (count > 0 && room.participants.every((item) => (item.question_index ?? 0) >= count)) {
          room.session.status = "completed";
        }
      }
      await this.state.storage.put("room", room);
      return json({ accepted: true, correct });
    }

    return json({ error: "Not found." }, 404);
  }

  async alarm() {
    const room = await this.state.storage.get("room");
    if (room?.expiresAt && room.expiresAt <= Date.now()) {
      await this.state.storage.delete("room");
    } else if (room?.expiresAt) {
      await this.state.storage.setAlarm(room.expiresAt);
    }
  }
}

function validName(value) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= 10;
}

function validRoomSetup(input) {
  const answerKeys = input?.answerKeys;
  const validAnswerKeys = answerKeys === undefined || (
    Array.isArray(answerKeys) &&
    answerKeys.length > 0 &&
    answerKeys.length <= 10 &&
    answerKeys.every((entry) =>
      entry &&
      typeof entry.question === "string" &&
      entry.question.trim().length > 0 &&
      entry.question.length <= 2000 &&
      typeof entry.correctAnswer === "string" &&
      entry.correctAnswer.length > 0 &&
      entry.correctAnswer.length <= 500 &&
      (entry.options === undefined || (Array.isArray(entry.options) && entry.options.length >= 2 &&
        entry.options.length <= 10 && entry.options.every((o) => typeof o === "string" && o.length <= 500) &&
        entry.options.includes(entry.correctAnswer)))
    )
  );
  return Boolean(
    input &&
      (input.durationMinutes === undefined || [0, 5, 10, 15, 20, 30, 45, 60, 90, 120].includes(input.durationMinutes)) &&
      validName(input.hostName) &&
      ["9", "10", "11", "12"].includes(String(input.grade)) &&
      (input.questionSource === undefined || ["chapter", "matric", "predicted", "mixed"].includes(input.questionSource)) &&
      typeof input.subject === "string" &&
      input.subject.trim().length > 0 &&
      input.subject.trim().length <= 80 &&
      ["all", "easy", "medium", "hard"].includes(String(input.difficulty ?? "all").toLowerCase()) &&
      (!input.sessionCode || /^[A-HJ-NP-Z2-9]{6}$/i.test(input.sessionCode)) &&
      validAnswerKeys &&
      (!input.sessionCode || Array.isArray(answerKeys)),
  );
}

function isHost(room, participantId) {
  return room.participants.some((participant) => participant.id === participantId && participant.is_host);
}

function withCors(response, request) {
  const headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", request.headers.get("origin") ?? "*");
  headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
  headers.set("access-control-allow-headers", "content-type");
  headers.set("vary", "origin");
  return new Response(response.body, { status: response.status, headers });
}

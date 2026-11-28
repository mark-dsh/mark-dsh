// src/client/voice.js
var import_react58 = require("react");
var plainSpeech = (text) => stripHeader(text).replace(/```[\s\S]*?```/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`#>|~-]+/g, " ").replace(/\s+/g, " ").trim();
var VOICE_LABELS = {
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
  paused: "Paused",
  setup: "Voice input needs its speech model",
  preparing: "Preparing voice input…",
  unsupported: "Voice chat is not available in this browser"
};
var CAPTURE_NOTES = { blocked: "Microphone access is blocked", unavailable: "Voice chat is not available in this browser", "too-long": "That was too long to recognize" };
function watchReply(read, watch, consume) {
  let off = () => {
  };
  let consumed = false;
  const attempt = () => {
    if (consumed) return;
    const text = read();
    if (text === void 0) return;
    consumed = true;
    off();
    consume(text);
  };
  off = watch(attempt);
  attempt();
  return () => {
    consumed = true;
    off();
  };
}
function useMicLevel(enabled) {
  const [level, setLevel] = (0, import_react58.useState)(0);
  (0, import_react58.useEffect)(() => {
    if (!enabled || !navigator.mediaDevices?.getUserMedia) return void 0;
    let stream = null;
    let audio = null;
    let frame = 0;
    let stopped = false;
    navigator.mediaDevices.getUserMedia({ audio: true }).then((media) => {
      if (stopped) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = media;
      audio = new AudioContext();
      const analyser = audio.createAnalyser();
      analyser.fftSize = 256;
      audio.createMediaStreamSource(media).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let smooth = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const value of data) sum += ((value - 128) / 128) ** 2;
        smooth = smooth * 0.8 + Math.min(1, Math.sqrt(sum / data.length) * 4) * 0.2;
        setLevel(Math.round(smooth * 100) / 100);
        frame = requestAnimationFrame(tick);
      };
      tick();
    }).catch(() => {
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      void audio?.close().catch(() => {
      });
      setLevel(0);
    };
  }, [enabled]);
  return level;
}
function VoiceMode({ sessionId, paneLeft, roster, actions, useSessions, useSessionStatus }) {
  const bot = roster.byId[sessionId];
  const room2 = roster.roomsById[sessionId];
  const name = bot?.name ?? room2?.name ?? t("Bot");
  const running = useSessionStatus((map) => map.get(sessionId)?.running === true);
  const lastReply = useSessions((list) => {
    const outline = list.projectionsBySession?.[sessionId]?.values?.turnOutline ?? list.byId[sessionId]?.projectionValues?.turnOutline;
    const entry = Array.isArray(outline) ? outline[outline.length - 1] : void 0;
    return entry ? `${outline.length}|${entry.turn}` : "0|";
  });
  const [speech] = (0, import_react58.useState)(() => actions.speech());
  const [phase, setPhase] = (0, import_react58.useState)(speech ? "starting" : speechApi() ? "listening" : "unsupported");
  const [catalog, setCatalog] = (0, import_react58.useState)(null);
  const [heard, setHeard] = (0, import_react58.useState)("");
  const [said, setSaid] = (0, import_react58.useState)("");
  const [note, setNote] = (0, import_react58.useState)("");
  const [serviceLevel, setServiceLevel] = (0, import_react58.useState)(0);
  const [cycle, setCycle] = (0, import_react58.useState)(0);
  const waiting = (0, import_react58.useRef)(null);
  const reader = (0, import_react58.useRef)(null);
  const reply = (0, import_react58.useRef)(lastReply);
  reply.current = lastReply;
  const turn = (0, import_react58.useRef)(0);
  const prefsRef = (0, import_react58.useRef)(roster.prefs);
  prefsRef.current = roster.prefs;
  const close = () => {
    turn.current += 1;
    reader.current?.stop();
    window.speechSynthesis?.cancel();
    actions.closeVoice();
  };
  useEscape(close);
  const submit = (text) => {
    setHeard(text);
    setPhase("thinking");
    waiting.current = reply.current.split("|")[0];
    void actions.send(sessionId, text.trim()).catch(() => setPhase("listening"));
  };
  const dictation = useDictation((text, final) => {
    setHeard(text);
    if (!final) return;
    dictation.stop();
    submit(text);
  });
  (0, import_react58.useEffect)(() => {
    if (!note) return void 0;
    const timer = setTimeout(() => setNote(""), 2600);
    return () => clearTimeout(timer);
  }, [note]);
  (0, import_react58.useEffect)(() => {
    if (!speech) return void 0;
    let live = true;
    speechCatalog(speech).then(({ catalog: next, usable }) => {
      if (!live) return;
      setCatalog(next);
      setPhase(usable ? "listening" : "setup");
    }, () => {
      if (live) setPhase("setup");
    });
    return () => {
      live = false;
    };
  }, [speech]);
  const listen = phase === "listening";
  (0, import_react58.useEffect)(() => {
    if (speech || !listen || dictation.listening) return void 0;
    const timer = setTimeout(() => dictation.start({ continuous: false, onEnd: () => {
    } }), 250);
    return () => clearTimeout(timer);
  }, [listen, dictation.listening]);
  (0, import_react58.useEffect)(() => {
    if (phase !== "listening") dictation.stop();
  }, [phase]);
  (0, import_react58.useEffect)(() => {
    if (!speech || !catalog || !listen) return void 0;
    const own = turn.current;
    let capture = null;
    let frame = 0;
    let stopped = false;
    let smooth = 0;
    const detect = turnDetector();
    const limit = Math.max(1, catalog.maxDurationSeconds - 1) * 1e3;
    const finish = async (current) => {
      setPhase("transcribing");
      try {
        const wave = await current.finish(catalog.maxDurationSeconds);
        const text = wave ? await transcribeWave(speech, catalog, wave, new AbortController().signal) : "";
        if (turn.current !== own) return;
        if (text) submit(text);
        else setPhase("listening");
      } catch (error) {
        if (turn.current !== own) return;
        setNote(t(CAPTURE_NOTES[error?.kind] ?? "Couldn't hear that"));
        setPhase("listening");
      }
    };
    openCapture().then((opened) => {
      if (stopped) {
        opened.cancel();
        return;
      }
      capture = opened;
      const began = performance.now();
      const tick = () => {
        const now = performance.now();
        const level2 = capture.level();
        smooth = smooth * 0.8 + level2 * 0.2;
        setServiceLevel(Math.round(smooth * 100) / 100);
        const state = detect(level2, now);
        if (state === "done" || state === "speech" && now - began >= limit) {
          const current = capture;
          capture = null;
          setServiceLevel(0);
          void finish(current);
          return;
        }
        if (state === "waiting" && now - began >= limit) {
          setCycle((value) => value + 1);
          return;
        }
        frame = requestAnimationFrame(tick);
      };
      tick();
    }, (error) => {
      if (stopped) return;
      setNote(t(CAPTURE_NOTES[error?.kind] ?? "Couldn't hear that"));
      setPhase("paused");
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      capture?.cancel();
      setServiceLevel(0);
    };
  }, [speech, catalog, listen, cycle]);
  (0, import_react58.useEffect)(() => {
    if (phase !== "thinking" || running || waiting.current === null) return void 0;
    const count = lastReply.slice(0, lastReply.indexOf("|"));
    const seq = Number(lastReply.slice(lastReply.indexOf("|") + 1));
    if (count === waiting.current) return void 0;
    const speak = async (text) => {
      waiting.current = null;
      const spoken = plainSpeech(text);
      setSaid(spoken);
      setHeard("");
      if (!spoken) {
        setPhase("listening");
        return;
      }
      setPhase("speaking");
      const player2 = reader.current ??= createReplyReader({
        readStatus: () => actions.deepseekServices(),
        synthesize: typeof actions.synthesizeSpeech === "function" ? (body, signal) => actions.synthesizeSpeech(body, signal) : void 0,
        prefs: () => prefsRef.current,
        makeCloud: createCloudSpeaker,
        makeSystem: () => createReplySpeaker(window),
        onNote: (event) => setNote(event.kind === "cloud-failed" ? t("DeepSeek could not read that ({reason}). Reading with the system voice.", { reason: event.reason ?? "" }) : t("The DeepSeek voice is not ready ({reason}). Reading with the system voice.", { reason: event.reason || t("no key") }))
      });
      const outcome = await player2.say(spoken, { voice: prefsRef.current?.deepseekServices?.voice });
      if (outcome === "aborted") return;
      setPhase((current) => current === "speaking" ? "listening" : current);
    };
    return watchReply(
      () => actions.closingReply(sessionId, seq),
      (listener) => actions.watchTurns(sessionId, listener),
      (text) => {
        if (text === null) {
          waiting.current = null;
          setPhase("listening");
          return;
        }
        speak(text);
      }
    );
  }, [phase, running, lastReply]);
  (0, import_react58.useEffect)(() => () => {
    reader.current?.stop();
    window.speechSynthesis?.cancel();
  }, []);
  (0, import_react58.useEffect)(() => () => {
    reader.current?.stop();
  }, [sessionId]);
  const micLevel = useMicLevel(!speech && phase === "listening" && dictation.listening);
  const level = speech ? serviceLevel : micLevel;
  const markState = phase === "thinking" || phase === "transcribing" ? "thinking" : phase === "speaking" ? "sending" : "idle";
  const blocked = phase === "unsupported" || phase === "setup" || phase === "starting" || phase === "preparing";
  const togglePause = () => {
    if (phase === "paused") {
      setPhase("listening");
      return;
    }
    turn.current += 1;
    reader.current?.stop();
    window.speechSynthesis?.cancel();
    setPhase("paused");
  };
  (0, import_react58.useEffect)(() => {
    if (phase !== "preparing" || !speech) return void 0;
    let stopped = false;
    let timer;
    const tick = async () => {
      try {
        const { catalog: next } = await speechCatalog(speech);
        if (stopped) return;
        setCatalog(next);
        const step = preparationStep(next);
        if (step.state === "usable") {
          setPhase("listening");
          return;
        }
        if (step.state === "done") {
          setPhase("setup");
          if (step.failed) setNote(t("Couldn't prepare voice input"));
          return;
        }
        setNote(step.pct === void 0 ? "" : t("Downloading the speech model… {pct}%", { pct: step.pct }));
      } catch {
        if (!stopped) {
          setPhase("setup");
          return;
        }
      }
      timer = setTimeout(tick, 1500);
    };
    timer = setTimeout(tick, 800);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [phase, speech]);
  const openSetup = phase === "setup" ? actions.voiceSetup(catalog?.selection?.providerId) : null;
  const startSetup = () => {
    if (openSetup?.navigate) {
      close();
      openSetup.navigate();
      return;
    }
    turn.current += 1;
    setPhase("preparing");
    void Promise.resolve(openSetup.prepare()).then((started) => {
      if (started === false) {
        setPhase("setup");
        setNote(t("Couldn't prepare voice input"));
      }
    });
  };
  const caption = phase === "speaking" ? said : heard;
  const shownNote = note || dictation.note;
  return (0, import_react58.createElement)(
    "div",
    { className: "bt-pane bt-voice-pane", style: { left: paneLeft } },
    (0, import_react58.createElement)(
      "div",
      { className: "bt-voice-stage", role: "dialog", "aria-label": t("Voice chat with {name}", { name }), "data-phase": phase === "transcribing" ? "thinking" : phase },
      (0, import_react58.createElement)(
        "div",
        { className: "bt-voice-orb", style: { "--bt-level": level } },
        (0, import_react58.createElement)("span", { className: "bt-voice-ring", "aria-hidden": true }),
        (0, import_react58.createElement)("span", { className: "bt-voice-ring bt-voice-ring-2", "aria-hidden": true }),
        bot ? (0, import_react58.createElement)(BotMark, { bot, size: 112, state: markState, live: true, gaze: phase === "listening" }) : room2 ? (0, import_react58.createElement)(RoomAvatar, { room: room2, roster, size: 112 }) : null
      ),
      (0, import_react58.createElement)("div", { className: "bt-voice-name" }, name),
      (0, import_react58.createElement)(
        "div",
        { className: "bt-voice-status", role: "status" },
        phase === "thinking" ? (0, import_react58.createElement)(Shimmer, null, t("Thinking…")) : phase === "transcribing" ? (0, import_react58.createElement)(Shimmer, null, t("Recognizing…")) : VOICE_LABELS[phase] ? t(VOICE_LABELS[phase]) : ""
      ),
      (0, import_react58.createElement)("div", { className: "bt-voice-caption", key: `${phase}:${caption.slice(0, 12)}` }, caption),
      openSetup ? (0, import_react58.createElement)("button", { type: "button", className: "bt-voice-setup", onClick: startSetup }, t("Set up voice input")) : null,
      shownNote ? (0, import_react58.createElement)("div", { className: "bt-voice-note" }, shownNote) : null
    ),
    (0, import_react58.createElement)(
      "div",
      { className: "bt-voice-bar" },
      (0, import_react58.createElement)("button", {
        type: "button",
        className: "bt-voice-btn",
        "aria-pressed": phase === "paused",
        disabled: blocked,
        "aria-label": phase === "paused" ? t("Resume listening") : t("Pause"),
        onClick: togglePause
      }, (0, import_react58.createElement)(MicIcon, { size: 20 }), phase === "paused" ? (0, import_react58.createElement)("span", { className: "bt-voice-slash", "aria-hidden": true }) : null),
      (0, import_react58.createElement)("button", { type: "button", className: "bt-voice-btn bt-voice-end", "aria-label": t("End voice chat"), onClick: close }, (0, import_react58.createElement)(CloseIcon))
    )
  );
}


// src/client/speech-playback.js
var CJK = /\p{Script=Han}/u;
var EDGE = /^\s+|\s+$/g;
var ALWAYS_END = /^[!?。！？…；;]/;
var CLOSER = /^['"”’」』）)\]]/;
var ABBREV = /(?:^|[\s(["'“‘])(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)$/i;
var LIST_NUM = /(?:^|\s)\d{1,3}$/;
function splitSentences(paragraph) {
  const out = [];
  let start = 0;
  let at = 0;
  const len = paragraph.length;
  while (at < len) {
    const ch = paragraph[at];
    if (ALWAYS_END.test(ch)) {
      at += 1;
      while (at < len && (ALWAYS_END.test(paragraph[at]) || paragraph[at] === "." || CLOSER.test(paragraph[at]))) at += 1;
      out.push(paragraph.slice(start, at));
      start = at;
      continue;
    }
    if (ch === ".") {
      let end = at + 1;
      while (end < len && paragraph[end] === ".") end += 1;
      const singleDot = end === at + 1;
      let after = end;
      while (after < len && CLOSER.test(paragraph[after])) after += 1;
      const atBoundary = after === len || /\s/.test(paragraph[after]);
      const before = paragraph.slice(start, at);
      const isAbbrev = singleDot && (ABBREV.test(before) || after < len && LIST_NUM.test(before));
      if (atBoundary && !isAbbrev) {
        out.push(paragraph.slice(start, after));
        start = after;
        at = after;
        continue;
      }
      at = end;
      continue;
    }
    at += 1;
  }
  if (start < len) out.push(paragraph.slice(start));
  return out;
}
var SOFT = /[\s,，、：:—–-][^,，、：:—–-\s]*$/;
var billedLength = (text) => {
  let count = 0;
  for (const char of text) count += CJK.test(char) ? 2 : 1;
  return count;
};
var billedSlice = (text, limit) => {
  let count = 0;
  let end = 0;
  for (const char of text) {
    count += CJK.test(char) ? 2 : 1;
    if (count > limit) break;
    end += char.length;
  }
  if (end === 0) return [...text][0];
  const soft = SOFT.exec(text.slice(0, end));
  return soft !== null && soft.index >= Math.floor(end / 2) ? text.slice(0, soft.index + 1) : text.slice(0, end);
};
var splitSpeech = (text, limit = 800) => {
  const chunks = [];
  const push = (piece) => {
    let rest = piece.replace(EDGE, "");
    while (rest !== "") {
      const part = billedLength(rest) <= limit ? rest : billedSlice(rest, limit);
      chunks.push(part.replace(EDGE, ""));
      rest = rest.slice(part.length).replace(EDGE, "");
    }
  };
  for (const paragraph of String(text ?? "").split(/\n\s*\n/)) {
    for (const sentence of splitSentences(paragraph)) push(sentence);
  }
  return chunks.filter((chunk) => chunk !== "");
};
var replyVoice = (prefs) => prefs?.deepseekServices?.tts === "deepseek" ? "deepseek" : "system";
var voiceAfterSwitch = (voice, targetId) => voice === null || voice === void 0 || voice === targetId ? voice : null;
var voiceSaveOutcome = (confirmed, next, error) => {
  if (error !== void 0 && error !== null) {
    return { status: confirmed ?? void 0, error: String(error?.message ?? error), failed: true };
  }
  if (next?.tts === void 0) return { status: confirmed ?? void 0, error: "", failed: false };
  return { status: next, error: "", failed: false };
};
var applyVoiceStatus = (status, tts) => {
  if (!status || !status.tts) return status;
  const chosen = tts === "deepseek";
  return {
    ...status,
    tts: { ...status.tts, enabled: chosen, ready: chosen && status.tts.configured === true },
    preferences: { ...status.preferences ?? {}, tts }
  };
};
var voiceOption = (status) => {
  const configured = status?.tts?.configured === true;
  return { selectable: configured, active: status?.tts?.ready === true };
};
function speakChunk(win, chunk, lang, own, generation) {
  return new Promise((resolve2) => {
    const synth = win?.speechSynthesis;
    if (!synth || typeof win.SpeechSynthesisUtterance !== "function") {
      resolve2("failed");
      return;
    }
    const utterance = new win.SpeechSynthesisUtterance(chunk);
    utterance.lang = lang;
    let settled = false;
    const finish = (outcome) => {
      if (settled) return;
      settled = true;
      utterance.onend = utterance.onerror = null;
      resolve2(own === generation() ? outcome : "aborted");
    };
    utterance.onend = () => finish("done");
    utterance.onerror = () => finish("failed");
    synth.speak(utterance);
  });
}
var createReplySpeaker = (win) => {
  let generation = 0;
  let genOf = () => generation;
  let playing = Promise.resolve("done");
  let currentLang = "en-US";
  const run2 = async (chunks, lang, own) => {
    for (const chunk of chunks) {
      if (own !== generation) return "aborted";
      const outcome = await speakChunk(win, chunk, lang, own, genOf);
      if (own !== generation || outcome === "aborted") return "aborted";
      if (outcome === "failed") return "failed";
    }
    return "done";
  };
  return {
    say(text) {
      const chunks = splitSpeech(text);
      if (chunks.length === 0) return Promise.resolve("done");
      generation += 1;
      const own = generation;
      win?.speechSynthesis?.cancel();
      currentLang = CJK.test(text) ? "zh-CN" : "en-US";
      playing = run2(chunks, currentLang, own);
      return playing;
    },
    stop() {
      generation += 1;
      win?.speechSynthesis?.cancel();
    },
    lang() {
      return currentLang;
    },
    wait() {
      return playing;
    }
  };
};
var bytesOf = (base64) => {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index);
  return bytes;
};
var player = null;
var unlocking = null;
var unlockPlayback = (win = typeof window === "undefined" ? void 0 : window) => {
  if (player !== null) return Promise.resolve(true);
  if (typeof win?.Audio !== "function") return Promise.resolve(false);
  if (unlocking !== null) return unlocking;
  unlocking = (async () => {
    try {
      const audio = new win.Audio();
      audio.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=";
      audio.volume = 0;
      await audio.play();
      player = audio;
      return true;
    } catch {
      player = null;
      return false;
    } finally {
      unlocking = null;
    }
  })();
  return unlocking;
};
var playbackUnlocked = () => player !== null;
var playbackAllowed = () => typeof Audio !== "function" || player !== null;
var playClip = (clip2, signal) => new Promise((resolve2) => {
  if (signal?.aborted || typeof Audio !== "function") {
    resolve2(signal?.aborted ? "aborted" : "failed");
    return;
  }
  if (typeof clip2?.audioBase64 !== "string" || clip2.audioBase64 === "") {
    resolve2("failed");
    return;
  }
  let url;
  try {
    url = URL.createObjectURL(new Blob([bytesOf(clip2.audioBase64)], { type: clip2.mediaType || "audio/wav" }));
  } catch {
    resolve2("failed");
    return;
  }
  const audio = player ?? new Audio();
  let settled = false;
  const finish = (outcome) => {
    if (settled) return;
    settled = true;
    signal?.removeEventListener("abort", onAbort);
    audio.onended = audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    URL.revokeObjectURL(url);
    resolve2(outcome);
  };
  const onAbort = () => finish("aborted");
  audio.onended = () => finish("done");
  audio.onerror = () => finish("failed");
  signal?.addEventListener("abort", onAbort, { once: true });
  audio.src = url;
  audio.volume = 1;
  Promise.resolve().then(() => audio.play()).catch(() => finish("failed"));
});
var createCloudSpeaker = (synthesize) => {
  let generation = 0;
  let active = null;
  let playing = Promise.resolve("done");
  const run2 = async (text, voice, own) => {
    if (!playbackAllowed()) return { failed: "this browser has not allowed audio yet; open the voice chat from its button" };
    for (const chunk of splitSpeech(text)) {
      if (own !== generation) return "aborted";
      const abort = new AbortController();
      active = abort;
      let clip2;
      try {
        clip2 = await synthesize(chunk, voice, abort.signal);
      } catch (error) {
        if (active === abort) active = null;
        if (own !== generation) return "aborted";
        return { failed: error?.message ?? String(error) };
      }
      if (own !== generation) {
        if (active === abort) active = null;
        return "aborted";
      }
      const outcome = await playClip(clip2, abort.signal);
      if (active === abort) active = null;
      if (own !== generation || outcome === "aborted") return "aborted";
      if (outcome === "failed") return { failed: "the audio clip could not be played" };
    }
    return "done";
  };
  return {
    say(text, voice) {
      generation += 1;
      active?.abort();
      active = null;
      const own = generation;
      playing = run2(text, voice, own);
      return playing;
    },
    stop() {
      generation += 1;
      active?.abort();
      active = null;
    },
    wait() {
      return playing;
    }
  };
};


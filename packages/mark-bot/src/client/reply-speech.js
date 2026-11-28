// src/client/reply-speech.js
var createReplyReader = (ports) => {
  const { readStatus, synthesize, prefs, onNote, makeSystem } = ports;
  let generation = 0;
  let cloud = null;
  let system = null;
  const cloudVoice = () => {
    if (cloud === null) {
      cloud = ports.makeCloud((chunk, voice, signal) => synthesize({ text: chunk, ...voice === void 0 ? {} : { voice } }, signal));
    }
    return cloud;
  };
  return {
    generation: () => generation,
    stop() {
      generation += 1;
      cloud?.stop();
      system?.stop();
    },
    // Resolves 'done' | 'failed' | 'aborted' | 'unavailable'. Never throws: a missing
    // key, a dead network and a refused request all end as the system voice speaking.
    async say(text, options = {}) {
      const own = generation;
      const cancelled = () => generation !== own;
      const voice = options.voice;
      if (replyVoice(prefs()) === "deepseek" && typeof synthesize === "function") {
        let status;
        try {
          status = await readStatus();
        } catch {
          status = void 0;
        }
        if (cancelled()) return "aborted";
        if (status?.tts?.ready === true) {
          const outcome = await cloudVoice().say(text, voice);
          if (outcome === "aborted") return "aborted";
          if (outcome === "done") return "done";
          onNote?.({ kind: "cloud-failed", reason: outcome?.failed ?? "" });
        } else {
          onNote?.({ kind: "cloud-not-ready", reason: status?.tts?.reason ?? "" });
        }
      }
      if (cancelled()) return "aborted";
      if (system === null) system = makeSystem();
      return system.say(text);
    }
  };
};


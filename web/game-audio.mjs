const STORAGE_KEY = 'kethra-audio';
const CANNON_GAP = .13;
const DEFAULTS = { music:{ enabled:true, volume:16 }, effects:{ enabled:true, volume:80 } };
const EFFECTS_GAIN = .42;

function volumeValue(value, fallback) {
  return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : fallback;
}

function loadPreferences() {
  const preferences = structuredClone(DEFAULTS);
  try {
    preferences.effects.enabled = localStorage.getItem('kethra-sound') !== 'off';
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    for (const [channel, state] of Object.entries(preferences)) {
      const values = saved?.[channel];
      if (typeof values?.enabled === 'boolean') state.enabled = values.enabled;
      state.volume = volumeValue(values?.volume, state.volume);
    }
  } catch { /* Audio remains usable when storage is unavailable. */ }
  return preferences;
}

export function createGameAudio(media) {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const tracks = media.dataset.tracks.trim().split(/\s+/);
  const preferences = loadPreferences();
  const musicAvailable = Boolean(media.canPlayType('audio/mp4'));
  let context, effectsOutput, musicOutput, noise;
  let lastCannon = -Infinity;
  let trackIndex = 0;
  let matchActive = false;

  const effectsLevel = () => preferences.effects.enabled ? preferences.effects.volume / 100 * EFFECTS_GAIN : 0;
  const musicLevel = () => preferences.music.volume / 100;

  async function unlock() {
    if (!Audio || !(preferences.effects.enabled || (musicAvailable && preferences.music.enabled))) return false;
    try {
      if (!context) {
        context = new Audio();
        effectsOutput = context.createGain();
        effectsOutput.gain.value = effectsLevel();
        effectsOutput.connect(context.destination);
        noise = context.createBuffer(1, Math.ceil(context.sampleRate * .14), context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        if (musicAvailable) {
          try {
            const stream = context.createMediaElementSource(media);
            musicOutput = context.createGain();
            musicOutput.gain.value = musicLevel();
            stream.connect(musicOutput);
            musicOutput.connect(context.destination);
            media.volume = 1;
          } catch { musicOutput = undefined; }
        }
      }
      if (context.state !== 'running') await context.resume();
      return context.state === 'running';
    } catch {
      return false;
    }
  }

  function syncMusic() {
    if (!musicAvailable) return;
    if (!matchActive || !preferences.music.enabled || document.hidden) {
      media.pause();
      return;
    }
    if (!musicOutput) media.volume = musicLevel();
    if (!media.hasAttribute('src')) media.src = tracks[trackIndex];
    if (media.paused) void media.play().catch(() => {});
  }

  function setMatchActive(active) {
    matchActive = active;
    const ready = active ? unlock() : Promise.resolve(false);
    syncMusic();
    return ready;
  }

  media.addEventListener('ended', () => {
    trackIndex = (trackIndex + 1) % tracks.length;
    media.src = tracks[trackIndex];
    syncMusic();
  });

  document.addEventListener('visibilitychange', () => {
    if (matchActive && !document.hidden && preferences.music.enabled) void unlock();
    syncMusic();
  });

  function retryMusic(event) {
    if (!event.isTrusted || !musicAvailable || !matchActive || !preferences.music.enabled || document.hidden) return;
    if (!media.paused && (!context || context.state === 'running')) return;
    void unlock();
    syncMusic();
  }
  document.addEventListener('click', retryMusic, {capture:true});
  document.addEventListener('keydown', retryMusic, {capture:true});

  function savePreferences() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)); }
    catch { /* Audio still works for this session. */ }
  }

  function setEnabled(channel, value) {
    preferences[channel].enabled = value;
    savePreferences();
    if (value && (channel === 'effects' || matchActive)) void unlock();
    if (channel === 'music') syncMusic();
    else if (effectsOutput) effectsOutput.gain.setTargetAtTime(effectsLevel(), context.currentTime, .012);
  }

  function setVolume(channel, value) {
    const state = preferences[channel];
    state.volume = volumeValue(value, state.volume);
    savePreferences();
    if (channel === 'music') {
      if (musicOutput) musicOutput.gain.setTargetAtTime(musicLevel(), context.currentTime, .035);
      else media.volume = musicLevel();
    } else if (effectsOutput) {
      effectsOutput.gain.setTargetAtTime(effectsLevel(), context.currentTime, .012);
    }
  }

  function envelope(source, time, duration, volume, attack = .008) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    source.connect(gain);
    gain.connect(effectsOutput);
  }

  function tone(time, type, from, to, duration, volume) {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    envelope(oscillator, time, duration, volume);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  function cannon(time) {
    if (time - lastCannon < CANNON_GAP) return;
    lastCannon = time;
    const burst = context.createBufferSource();
    burst.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + .11);
    burst.connect(filter);
    envelope(filter, time, .13, .24, .003);
    burst.start(time);
    tone(time, 'triangle', 125, 43, .18, .26);
  }

  function play(cue) {
    if (!preferences.effects.enabled || !preferences.effects.volume || context?.state !== 'running') return;
    const time = context.currentTime;
    switch (cue) {
      case 'cannon':
        cannon(time);
        break;
      case 'wave':
        tone(time, 'triangle', 147, 147, .32, .17);
        tone(time + .1, 'sine', 220, 220, .37, .18);
        break;
      case 'purchase':
        tone(time, 'sine', 440, 440, .1, .17);
        tone(time + .06, 'triangle', 660, 660, .16, .14);
        break;
      case 'ability':
        tone(time, 'sine', 160, 420, .24, .2);
        tone(time + .07, 'triangle', 330, 520, .19, .12);
        break;
    }
  }

  const available = { music:musicAvailable, effects:Boolean(Audio) };
  return { available, settings:channel => ({ ...preferences[channel] }), setMatchActive, setEnabled, setVolume, play };
}

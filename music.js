// Train-ride music. With a Spotify link below, a small Spotify player sits in the corner.
// Without one, a button plays an original little waltz made in the browser.
// Nothing plays until the visitor asks.

// Paste a Spotify share link here (a song, playlist or album).
const SPOTIFY = 'https://open.spotify.com/track/3gFQOMoUwlR6aUZj81gCzu';

const BEAT = 0.52;
// One bar per chord: [bass note, two chord notes, melody on beats 1-3 (0 = rest)]. MIDI numbers.
const BARS = [
  [41, 57, 60, 76, 0, 72], [40, 55, 59, 74, 0, 71], [38, 53, 57, 72, 74, 76], [43, 55, 59, 74, 0, 0],
  [41, 57, 60, 81, 0, 76], [40, 55, 59, 79, 0, 74], [38, 53, 57, 77, 76, 72], [36, 52, 55, 72, 0, 0],
];

let context, out, timer, next, bar = 0;

function note(midi, at, length, volume, type) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

function schedule() {
  next = Math.max(next, context.currentTime + 0.05);
  while (next < context.currentTime + 0.8) {
    const [bass, a, b, ...melody] = BARS[bar++ % BARS.length];
    note(bass, next, BEAT * 3, 0.16, 'sine');
    for (const beat of [1, 2]) {
      note(a, next + beat * BEAT, BEAT * 1.4, 0.045, 'triangle');
      note(b, next + beat * BEAT, BEAT * 1.4, 0.045, 'triangle');
    }
    melody.forEach((m, i) => {
      if (!m) return;
      note(m, next + i * BEAT, 2.2, 0.11, 'sine');
      note(m + 12, next + i * BEAT, 0.7, 0.025, 'sine'); // music-box shimmer
    });
    next += BEAT * 3;
  }
}

function startTune() {
  if (!context) {
    context = new AudioContext();
    out = context.createGain();
    const echo = context.createDelay();
    const feedback = context.createGain();
    echo.delayTime.value = BEAT * 0.75;
    feedback.gain.value = 0.32;
    out.connect(context.destination);
    out.connect(echo).connect(feedback).connect(echo);
    feedback.connect(context.destination);
    next = 0;
  }
  context.resume();
  out.gain.value = 0.7;
  schedule();
  timer = setInterval(schedule, 200);
}

function stopTune() {
  clearInterval(timer);
  timer = undefined;
  context?.suspend();
}

const radio = document.createElement('div');
radio.className = 'radio';

const [, kind, id] = SPOTIFY.match(/(track|playlist|album)[/:]([A-Za-z0-9]+)/) ?? [];
if (id) {
  document.body.classList.add('has-player'); // makes room above the cards on narrow screens
  const plain = () => { // the plain embed, if Spotify's script can't load
    const player = document.createElement('iframe');
    player.src = `https://open.spotify.com/embed/${kind}/${id}`;
    player.title = 'Music for the ride, on Spotify';
    player.allow = 'autoplay; encrypted-media';
    radio.append(player);
  };
  const holder = document.createElement('div');
  radio.append(holder);
  // Spotify's iFrame API tells us when the track finishes, so it can go round again.
  window.onSpotifyIframeApiReady = (api) => {
    api.createController(holder, { uri: `spotify:${kind}:${id}`, width: 250, height: 80 }, (controller) => {
      let started = false, restarting = false;
      controller.addListener('playback_update', ({ data }) => {
        if (!data.isPaused && !data.isBuffering) started = true;
        const ended = data.duration > 0 && data.position >= data.duration - 400;
        if (!started || restarting || !ended) return;
        restarting = true; // one restart per finish
        controller.seek(0);
        controller.resume();
        setTimeout(() => { restarting = false; }, 3000);
      });
    });
  };
  const script = document.createElement('script');
  script.src = 'https://open.spotify.com/embed/iframe-api/v1';
  script.async = true;
  script.onerror = () => { holder.remove(); plain(); };
  document.body.append(script);
} else {
  const play = document.createElement('button');
  play.type = 'button';
  play.textContent = '♪ Play music';
  play.setAttribute('aria-pressed', 'false');
  play.onclick = () => {
    const on = !timer;
    if (on) startTune(); else stopTune();
    play.textContent = on ? '❚❚ Pause music' : '♪ Play music';
    play.setAttribute('aria-pressed', String(on));
  };
  radio.append(play);
}

document.body.append(radio);

'use strict';
(() => {
  // Each character encodes the measured level of a short part of the song, from A to Z.
  const songs = [
  [
    "city",
    "City Lights",
    "Synth-pop",
    "DHQIGJKKIHNLLMIEEFLPMMKHHHGMOHKFIJJLKMMOLGHLMJGLLJNOXSRTONQPPJQMKJJOPOKKNJJHLOMIOPKNLOMQQOMNRMMRNOLONJROJQUPNTONLJNJIJVZVXTUTSPTTQOLUULPXNJOMIEFFBBA"
  ],
  [
    "aurora",
    "Afterglow",
    "Deep house",
    "AWCXKBWBWKAWBVKAXEVMBXCWMBXCVMAXBULBWFWPEXEVPBYDTOBYDTPBWFTQDVERQCWEQQCVFRRBVGPSEVGNTCVHNTCVFMVBTIOUSWFJTIUPOVNVFMWIULKWMVIEXDSHGZDRGEXDRIIUGKFDGABA"
  ],
  [
    "canyon",
    "Red Canyon",
    "Country × EDM",
    "CXKCSGNRFQICUEHQDRKCVGLTHQMFSOHZJTMCVFIULMPGUOJRNISHTRFYEHWFVIFXIFYMORKTPGXNNUJRQHVKLUHSSGVOHXLRQHWFCCFEBCBICYLMQIUNFTJKPGUIGWJHTGVNHUKGWHPKEICBEBBA"
  ]
];
  const byId = id => document.getElementById(id);
  const audio = byId('audio');
  const bars = byId('bars');
  const seek = byId('seek');
  const volume = byId('volume');
  const mute = byId('mute');
  const message = byId('audio-message');
  let current = 0;
  let pendingSeek = null;
  let localClip = null;
  let download = null;
  let previousVolume = 0.8;
  function clock(seconds) {
    return Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2, '0');
  }
  function progress() {
    const time = pendingSeek ?? audio.currentTime;
    const length = Number.isFinite(audio.duration) ? audio.duration : 30;
    seek.max = length;
    seek.value = time;
    byId('elapsed').textContent = clock(time);
    byId('duration').textContent = clock(Math.round(length));
    seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(Math.round(length)));
    const count = bars.children.length;
    for (let i = 0; i < count; i++) {
      bars.children[i].classList.toggle('played', i < count * time/length);
    }
  }
  function plot() {
    const peaks = songs[current][3];
    const count = Math.min(peaks.length, Math.max(20, Math.floor(bars.clientWidth / 4.4)));
    const lines = document.createDocumentFragment();
    for (let i=0; i<count; i++) {
      const line = document.createElement('i');
      const peak = peaks.charCodeAt(Math.floor(i*peaks.length/count)) - 65;
      line.style.height = (7 + peak * 3.15) + '%';
      lines.append(line);
    }
    bars.replaceChildren(lines);
    progress();
  }
  function playback() {
    const playing = !audio.paused;
    document.body.classList.toggle('playing', playing);
    document.querySelector('.primary span').textContent = playing ? 'Pause demo' : 'Play demo';
    document.querySelector('.transport .toggle').setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + songs[current][1]);
  }
  function report() {
    message.hidden = false;
    message.textContent = 'This sample could not play. Try another track or reopen the page.';
    playback();
  }
  async function play() {
    message.hidden = true;
    if (audio.error) audio.load();
    try { await audio.play(); } catch (error) {
      if (error.name !== 'AbortError') report();
    }
  }
  function change(offset) {
    const resume = !audio.paused;
    audio.pause();
    download?.abort();
    download = null;
    if (localClip) URL.revokeObjectURL(localClip);
    localClip = null;
    pendingSeek = null;
    message.hidden = true;
    current = (current + offset + songs.length) % songs.length;
    const [file,title,genre] = songs[current];
    byId('art').src = 'assets/' + file + '.jpg';
    byId('track').textContent = title;
    byId('genre').textContent = genre;
    audio.src = 'assets/' + file + '.m4a';
    audio.load();
    plot();
    playback();
    if (resume) play();
  }
  document.querySelectorAll('.toggle').forEach(button => {
    button.addEventListener('click', () => audio.paused ? play() : audio.pause());
  });
  byId('prev').addEventListener('click', () => change(-1));
  byId('next').addEventListener('click', () => change(1));
  audio.addEventListener('error', report);
  for (const event of ['play','pause','ended']) audio.addEventListener(event, playback);
  for (const event of ['timeupdate','seeked','durationchange']) audio.addEventListener(event, progress);
  // Some static hosts return the complete file without supporting byte ranges.
  // On those hosts, seek against a local copy of this short excerpt.
  async function applySeek() {
    if (pendingSeek === null || download || !audio.readyState) return;
    if (localClip || location.protocol === 'file:' ||
        (audio.seekable.length && audio.seekable.end(0) >= pendingSeek)) {
      audio.currentTime = pendingSeek;
      pendingSeek = null;
      progress();
      return;
    }
    const request = new AbortController();
    download = request;
    try {
      const response = await fetch(audio.src, {signal:request.signal});
      if (!response.ok) throw Error('Audio unavailable');
      const clip = await response.blob();
      if (request.signal.aborted) return;
      const resume = !audio.paused;
      localClip = URL.createObjectURL(clip);
      audio.src = localClip;
      audio.load();
      if (resume) play();
    } catch (error) {
      if (!request.signal.aborted) {
        pendingSeek = null;
        message.hidden = false;
        message.textContent = 'Unable to seek in this sample. Try again when connected.';
        progress();
      }
    } finally {
      if (download === request) download = null;
    }
  }
  audio.addEventListener('loadedmetadata', applySeek);
  seek.addEventListener('input', () => {
    pendingSeek = seek.valueAsNumber;
    progress();
    if (audio.readyState) applySeek();
    else if (audio.networkState !== HTMLMediaElement.NETWORK_LOADING) audio.load();
  });
  function updateVolume() {
    const silent = audio.muted || audio.volume === 0;
    volume.value = silent ? 0 : Math.round(audio.volume * 100);
    volume.style.setProperty('--vol', volume.value + '%');
    mute.classList.toggle('silent',silent);
    mute.setAttribute('aria-label',silent ? 'Unmute' : 'Mute');
  }
  mute.addEventListener('click', () => {
    if (audio.volume === 0) { audio.volume = previousVolume; audio.muted = false; }
    else audio.muted = !audio.muted;
    updateVolume();
  });
  volume.addEventListener('input', () => {
    audio.volume = volume.valueAsNumber / 100;
    audio.muted = false;
    if (audio.volume) previousVolume = audio.volume;
    updateVolume();
  });
  audio.addEventListener('volumechange', updateVolume);
  audio.volume = previousVolume;
  updateVolume();
  audio.controls = false;
  audio.hidden = true;
  document.querySelectorAll('.timeline, .transport, .primary, .volume').forEach(el => el.hidden = false);
  if (audio.volume !== previousVolume) volume.hidden = true;
  plot();
  playback();
  window.addEventListener('resize', plot);
})();

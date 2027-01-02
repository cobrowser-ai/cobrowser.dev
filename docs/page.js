// The demo asks for access, as an agent does: it plays only once you allow it.
const $ = (id) => document.getElementById(id);
const demo = $('demo'), spot = $('spot'), yes = $('yes'), no = $('no');
// Made here, so that a dark page does not load the light one first.
const video = document.createElement('video');
Object.assign(video, { id: 'video', width: 1950, height: 978, muted: true, playsInline: true, preload: 'metadata' });
video.setAttribute('aria-label', 'A recording of Cobrowser: an agent asks for access, opens a hotel website, waits while you sign in, and saves three hotels to your list.');
let steps = {};
const SAYS = {
  asks: 'An agent wants to find you a hotel in Lisbon. It can do nothing until you say so.',
  denied: 'Denied. The agent is told no, and still can’t do anything.',
  stopped: 'Stopped, at once. The agent can do nothing more until you allow it again.',
  allow: 'You let it run with your profile, where your sign-ins are kept.',
  open: 'It opens the hotel website. On the left you see what it does, and why.',
  ask: 'It needs your account, and the site wants to see a human. So it stops, and asks you.',
  'sign-in': 'You sign in yourself, and tick “I’m not a robot”. While you type your password, the agent is kept off the page.',
  save: 'It carries on, compares the hotels, and saves the three best to your list.',
  done: 'It is finished, so its access ends.',
  history: 'You look back at what it did, with pictures.',
  end: 'Three hotels saved, and the agent never had your password. Booking is up to you.',
};
let said = '';
function say(what) {
  if (said === what) return;
  said = what;
  $('caption').textContent = SAYS[what];
  // While stopped the picture stays where it was.
  if (what !== 'stopped') demo.dataset.step = what === 'end' ? 'history' : what;
}
function show(state) {
  demo.dataset.state = state;
  yes.textContent = { asks: 'Run with my profile', denied: 'Run with my profile', runs: 'Stop access', stopped: 'Run with my profile', end: 'Play again' }[state];
  no.hidden = state !== 'asks';
  spot.hidden = !(state === 'asks' || state === 'denied');
}
function run(from) {
  if (from !== undefined) video.currentTime = from;
  show('runs');
  tick();
  video.play().catch(() => { show('asks'); say('asks'); });
}
function tick() {
  if (demo.dataset.state !== 'runs') return;
  let now = 'allow';
  for (const [name, at] of Object.entries(steps)) if (name !== 'end' && video.currentTime >= at) now = name;
  say(now);
}
yes.addEventListener('click', () => {
  const state = demo.dataset.state;
  if (state === 'runs') {
    video.pause();
    show('stopped');
    say('stopped');
  } else run(state === 'stopped' ? undefined : 0);
});
spot.addEventListener('click', () => run(0));
no.addEventListener('click', () => { show('denied'); say('denied'); yes.focus(); });
video.addEventListener('timeupdate', tick);
video.addEventListener('ended', () => { show('end'); say('end'); });

/** The recording that goes with the page's colours. One that is going on goes on in the other, at the same step. */
function use(scheme) {
  if (video.dataset.scheme === scheme) return;
  const { state } = demo.dataset, now = video.currentTime, before = steps;
  const { allow, steps: next } = window.DEMO[scheme];
  video.dataset.scheme = scheme;
  video.poster = `demo-${scheme}.jpg`;
  video.src = `demo-${scheme}.mp4`;
  steps = next;
  ['--x', 'top', '--w', 'height'].forEach((name, i) => spot.style.setProperty(name, `${allow[i]}%`));
  if (!['runs', 'stopped', 'end'].includes(state)) return;
  const step = Object.keys(before).findLast((name) => now >= before[name]) ?? 'allow';
  video.currentTime = next[step] + Math.min(now - before[step], 1);
  if (state === 'runs') video.play().catch(() => {});
}
use(window.THEME.now());
document.addEventListener('theme', () => use(window.THEME.now()));
$('screen').prepend(video);
$('bar').hidden = false;
show('asks');
say('asks');

if (navigator.clipboard) {
  const copy = $('copy');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('commands').textContent);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Select it and copy';
    }
    setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
  });
}

const theme = $('theme');
theme.querySelector(`[value="${window.THEME.get()}"]`).checked = true;
theme.addEventListener('change', (event) => window.THEME.set(event.target.value));
theme.hidden = false;

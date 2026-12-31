// The demo asks for access, as an agent does: it plays only once you allow it.
const $ = (id) => document.getElementById(id);
const video = $('video'), demo = $('demo'), spot = $('spot'), yes = $('yes'), no = $('no');
const { allow, steps } = window.DEMO;
const SAYS = {
  asks: 'An agent wants to renew your library books. It can do nothing until you say so.',
  denied: 'Denied. The agent is told no, and still can’t do anything.',
  stopped: 'Stopped, at once. The agent can do nothing more until you allow it again.',
  allow: 'You allow it.',
  open: 'It opens the library’s website. On the left you see what it does, and why.',
  ask: 'It needs an account, so it stops and asks you to sign in.',
  'sign-in': 'You sign in yourself. While you type your password, the agent is kept off the page.',
  renew: 'It carries on, and renews the two books that are due.',
  done: 'It is finished, so its access ends.',
  history: 'You look back at what it did, with pictures.',
  end: 'That was all of it. The books are renewed, and the agent never had your password.',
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
  yes.textContent = { asks: 'Allow access', denied: 'Allow access', runs: 'Stop access', stopped: 'Allow access', end: 'Play again' }[state];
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

video.controls = false;
['--x', 'top', '--w', 'height'].forEach((name, i) => spot.style.setProperty(name, `${allow[i]}%`));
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

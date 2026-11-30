'use strict';
const id = name => document.getElementById(name);
const dip = id('dip');
const poster = id('swan-poster');
const screen = id('swan-frame');

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scratch = document.createElement('canvas');
const width = screen.width, height = screen.height;
scratch.width = width;
scratch.height = 2 * height;
const input = scratch.getContext('2d', { willReadFrequently: true });
const output = screen.getContext('2d');
let wantsMotion = !reduced.matches, inView = true, requestId = 0;
let pendingFrame = null, lastFrame = -1, failed = !input || !output;
const videoCallbacks = typeof dip.requestVideoFrameCallback === 'function';

function drawFrame() {
  if (failed || dip.readyState < 2) return;
  try {
    input.drawImage(dip, 0, 0, width, height * 2);
    const image = input.getImageData(0, 0, width, height);
    const matte = input.getImageData(0, height, width, height).data;
    // The lower half of the same frame carries opacity. Its black border is clear.
    const clear = matte[0] + 3;
    for (let i = 0; i < matte.length; i += 4) {
      const a = matte[i];
      image.data[i + 3] = a <= clear ? 0 : a >= 252 ? 255 : a;
    }
    output.putImageData(image, 0, 0);
    poster.hidden = true;
  } catch {
    failed = true;
    poster.hidden = false;
    dip.pause();
  }
}
function schedule() {
  if (failed || dip.paused || pendingFrame !== null) return;
  pendingFrame = videoCallbacks ? dip.requestVideoFrameCallback(onFrame) : requestAnimationFrame(onFrame);
}
function onFrame(now, metadata) {
  pendingFrame = null;
  const n = Math.floor((metadata?.mediaTime ?? dip.currentTime) * 18 + 0.0001);
  if (n !== lastFrame) {
    drawFrame();
    lastFrame = n;
  }
  schedule();
}
function cancelFrame() {
  if (pendingFrame === null) return;
  if (videoCallbacks) dip.cancelVideoFrameCallback(pendingFrame);
  else cancelAnimationFrame(pendingFrame);
  pendingFrame = null;
}
function sync() {
  const token = ++requestId;
  if (!failed && wantsMotion && inView && !document.hidden) {
    if (dip.paused) {
      dip.muted = true;
      dip.play()?.catch(() => {
        if (token === requestId) wantsMotion = false;
      });
    }
  } else dip.pause();
}
dip.addEventListener('play', schedule);
dip.addEventListener('playing', schedule);
dip.addEventListener('pause', cancelFrame);
dip.addEventListener('seeked', drawFrame);
reduced.addEventListener('change', () => { wantsMotion = !reduced.matches; sync(); });
document.addEventListener('visibilitychange', sync);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting; sync();
  }, { threshold: .12 }).observe(document.querySelector('.study'));
}
sync();

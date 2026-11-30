'use strict';

const video = document.getElementById('swan-video');
const poster = document.getElementById('swan-poster');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let inView = !('IntersectionObserver' in window);

function syncPlayback() {
  if (reducedMotion.matches || document.hidden || !inView) {
    video.pause();
    if (reducedMotion.matches) poster.hidden = false;
    return;
  }

  if (video.paused) {
    video.muted = true;
    video.play().catch(() => {
      if (video.paused) poster.hidden = false;
    });
  }
}

video.addEventListener('playing', () => {
  poster.hidden = !reducedMotion.matches;
});
video.addEventListener('error', () => { poster.hidden = false; });
document.addEventListener('visibilitychange', syncPlayback);
reducedMotion.addEventListener('change', syncPlayback);

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }).observe(video);
}
syncPlayback();

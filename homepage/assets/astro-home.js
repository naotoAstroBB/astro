(() => {
  'use strict';
  if (!('animate' in Element.prototype) || !window.matchMedia) return;
  const setting = window.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [...document.querySelectorAll('main [data-enter]')];
  const clamp = value => Math.max(0, Math.min(1, value));
  let tracked = [], frame = 0;
  function update() {
    frame = 0;
    if (setting.matches) return;
    const vh = document.documentElement.clientHeight;
    const active = document.activeElement;
    const values = tracked.map(({el}) => {
      if (el.contains(active)) return 1;
      return clamp((vh * .95 - el.getBoundingClientRect().top) / Math.min(320, vh * .44));
    });
    for (let i = 0; i < tracked.length; i++) tracked[i].motion.currentTime = values[i] * 1000;
  }
  function schedule() {
    if (!frame && !setting.matches) frame = requestAnimationFrame(update);
  }
  function setup() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const {motion} of tracked) motion.cancel();
    tracked = [];
    if (setting.matches) return;
    const travel = window.innerWidth < 640 ? 21 : 34;
    tracked = targets.map(el => {
      const motion = el.animate([
        {opacity: .26, transform: 'translate3d(' + (-travel) + 'px,0,0)'},
        {opacity: 1, transform: 'translate3d(0,0,0)'}
      ], {duration: 1000, fill: 'both'});
      motion.pause();
      return {el, motion};
    });
    update();
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule, {passive: true});
  window.addEventListener('load', schedule, {once: true});
  document.addEventListener('focusin', schedule);
  if (setting.addEventListener) setting.addEventListener('change', setup);
  else if (setting.addListener) setting.addListener(setup);
  setup();
})();
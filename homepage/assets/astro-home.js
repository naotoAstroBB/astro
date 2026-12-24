(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('am-home-entered');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.17});
  for (const element of document.querySelectorAll('main [data-enter]')) observer.observe(element);
})();
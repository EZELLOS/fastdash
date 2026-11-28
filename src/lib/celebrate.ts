/**
 * Lightweight, zero-dependency confetti sparkle burst for Approval celebrations.
 * Automatically cleans up DOM nodes after 1.1s and respects prefers-reduced-motion.
 */
export function triggerCelebration() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const colors = ['#402D7F', '#7957D5', '#C7B7F5', '#39B982', '#F59E2D', '#E87586'];
  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
  document.body.appendChild(container);

  const count = 30;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const size = 6 + Math.random() * 6;
    const startX = 35 + Math.random() * 30; // center burst (35%..65% vw)
    const startY = 38 + Math.random() * 14; // upper-middle burst
    const angle = Math.random() * Math.PI * 2;
    const velocity = 90 + Math.random() * 170;
    const dx = Math.cos(angle) * velocity;
    const dy = Math.sin(angle) * velocity - 50;
    const rot = (Math.random() - 0.5) * 540;
    const isCircle = Math.random() > 0.5;

    p.style.cssText = `
      position:absolute;
      left:${startX}vw;
      top:${startY}vh;
      width:${size}px;
      height:${isCircle ? size : size * 0.55}px;
      border-radius:${isCircle ? '9999px' : '2px'};
      background:${colors[i % colors.length]};
      opacity:1;
      transform:translate(0,0) rotate(0deg);
      transition:transform 0.95s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.95s ease-out;
    `;
    container.appendChild(p);

    requestAnimationFrame(() => {
      p.style.transform = `translate(${dx}px, ${dy + 90}px) rotate(${rot}deg)`;
      p.style.opacity = '0';
    });
  }

  window.setTimeout(() => {
    container.remove();
  }, 1100);
}

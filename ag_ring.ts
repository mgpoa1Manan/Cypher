/**
 * The Antigravity-style ring: a closed loop whose outline continuously ripples (three overlapping waves),
 * stroked with a rotating blue / green / yellow / red gradient and a soft glow. T is time in seconds.
 */
export function drawAGRing(ctx: CanvasRenderingContext2D, size: number, T: number, intensity = 1) {
  const R = size * 0.68 * (1 + 0.05 * Math.sin(T * 2.2)); // gentle breathing
  const N = 96, pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const w = 0.1 * Math.sin(3 * a + T * 1.7) + 0.06 * Math.sin(5 * a - T * 1.2) + 0.035 * Math.sin(2 * a + T * 0.9);
    const r = R * (1 + w * intensity);
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  const g = ctx.createConicGradient(T * 0.9, 0, 0);
  g.addColorStop(0, '#4285F4'); g.addColorStop(0.25, '#34A853'); g.addColorStop(0.5, '#FBBC05'); g.addColorStop(0.75, '#EA4335'); g.addColorStop(1, '#4285F4');
  ctx.lineJoin = 'round'; ctx.strokeStyle = g;
  ctx.save(); ctx.filter = 'blur(2px)'; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(2.5, size * 0.3); path(); ctx.stroke(); ctx.restore();
  ctx.lineWidth = Math.max(1.4, size * 0.17); path(); ctx.stroke();
}

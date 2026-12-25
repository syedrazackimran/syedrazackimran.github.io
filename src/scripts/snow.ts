// "Code snow": a few code symbols drifting down the hero. Decoration only.
// Fades out around the face and the text, sleeps when off screen, never runs with reduced motion.
export {}; // its own scope, apart from site.ts
const hero = document.querySelector<HTMLElement>(".hero");
const canvas = document.querySelector<HTMLCanvasElement>(".snow");
const ctx = canvas?.getContext("2d");
const still = window.matchMedia("(prefers-reduced-motion: reduce)");

if (hero && canvas && ctx) {
  const glyphs = ["{ }", "</>", "let", "func", "var", ";", "[ ]", "->", "@State", "?."];
  type Flake = { x: number; y: number; size: number; speed: number; phase: number; text: string };
  type Box = { l: number; t: number; r: number; b: number };
  let flakes: Flake[] = [];
  let clear: Box[] = [];
  let w = 0;
  let h = 0;
  let frame = 0;
  let last = 0;
  let visible = true;

  const flake = (y: number): Flake => ({
    x: Math.random() * w,
    y,
    size: 11 + Math.random() * 8,
    speed: 14 + Math.random() * 22,
    phase: Math.random() * Math.PI * 2,
    text: glyphs[Math.floor(Math.random() * glyphs.length)]!,
  });

  // Where symbols must not show: the text, and the face inside the cover-cropped photo.
  const measure = () => {
    const o = hero.getBoundingClientRect();
    const box = (r: DOMRect): Box => ({ l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top });
    clear = [...hero.querySelectorAll(".greeting, h1 .t > span, .motto, .hero-side p, .hero-side .row")].map((e) => box(e.getBoundingClientRect()));
    const photo = hero.querySelector<HTMLElement>(".hero-photo");
    const img = photo?.querySelector("img");
    if (photo && img?.naturalWidth) {
      const s = Math.max(photo.offsetWidth / img.naturalWidth, photo.offsetHeight / img.naturalHeight);
      const iw = img.naturalWidth * s;
      const ih = img.naturalHeight * s;
      const x = photo.offsetLeft + (photo.offsetWidth - iw) / 2;
      clear.push({ l: x + iw * 0.27, t: photo.offsetTop + ih * 0.04, r: x + iw * 0.67, b: photo.offsetTop + ih * 0.36 });
    }
  };

  const resize = () => {
    w = hero.clientWidth;
    h = hero.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = w > 900 ? 28 : 14;
    flakes = Array.from({ length: count }, () => flake(Math.random() * h));
    measure();
  };

  const draw = (t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = getComputedStyle(hero).getPropertyValue("--hero-accent");
    ctx.textAlign = "center";
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i]!;
      f.y += f.speed * dt;
      if (f.y > h + 20) flakes[i] = flake(-20);
      const x = f.x + Math.sin(t / 1400 + f.phase) * 14;
      // 0 inside a protected box, back to full strength 48px away from it
      const gap = Math.min(48, ...clear.map((c) => Math.hypot(Math.max(c.l - x, 0, x - c.r), Math.max(c.t - f.y, 0, f.y - c.b))));
      ctx.globalAlpha = 0.34 * Math.max(0, (gap - 12) / 36);
      ctx.font = `600 ${f.size}px Manrope, sans-serif`;
      ctx.fillText(f.text, x, f.y);
    }
    frame = requestAnimationFrame(draw);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (still.matches || !visible) return ctx.clearRect(0, 0, w, h);
    frame = requestAnimationFrame(draw);
  };

  resize();
  new ResizeObserver(() => {
    if (hero.clientWidth !== w || hero.clientHeight !== h) resize();
  }).observe(hero);
  // The text slides in on load, so measure again once it has settled.
  window.setTimeout(measure, 3000);
  document.fonts?.ready.then(measure);
  new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    sync();
  }).observe(hero);
  still.addEventListener("change", sync);
}

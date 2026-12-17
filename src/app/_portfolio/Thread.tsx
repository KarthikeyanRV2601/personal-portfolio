"use client";

import { useEffect, useRef, useState } from "react";
import s from "./Portfolio.module.css";

const tau = 2 * Math.PI;
const steps = 288;
const bundle = 104;

// A trefoil curve with an elliptical cross-section. Sweep individual fibres
// along a rotating local frame so the whole knot can turn in three dimensions.
function draw(ctx: CanvasRenderingContext2D, size: number, time: number, dark: boolean,
              pointer: { x: number; y: number; force: number; pulse: number }) {
  const mx = pointer.x * pointer.force;
  const my = pointer.y * pointer.force;
  const pitch = .28 + .17 * Math.cos(time * .27) - .39 * my;
  const yaw = -.37 + .23 * Math.sin(time * .19) + .45 * mx;
  const roll = .38 + .1 * Math.sin(time * .14) + mx * .12;
  const [cp, sp, cy, sy, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw),
    Math.sin(yaw), Math.cos(roll), Math.sin(roll)];
  const scale = size / 8;
  const samples = Array.from({ length: steps + 1 }, (_, i) => {
    const t = tau * i / steps;
    const x = Math.sin(t) + 2 * Math.sin(t * 2);
    const y = Math.cos(t) - 2 * Math.cos(t * 2);
    const z = -1.22 * Math.sin(t * 3);
    const dx = Math.cos(t) + 4 * Math.cos(t * 2);
    const dy = -Math.sin(t) + 4 * Math.sin(t * 2);
    const dz = -3.66 * Math.cos(3 * t);
    const xy = Math.hypot(dx, dy);
    const len = Math.hypot(xy, dz);
    const rotate = (a: number, b: number, c: number) => {
      const u = a * cy + c * sy, v = c * cy - a * sy;
      const h = b * cp - v * sp;
      return { x: cr * u - sr * h, y: sr * u + cr * h, z: b * sp + v * cp };
    };
    const p = rotate(x, y, z);
    const n = rotate(-dy / xy, dx / xy, 0);
    const b = rotate(-dx * dz / (len * xy), -dy * dz / (len * xy), xy / len);
    const twist = t * 2 + time * .23 + .66 * Math.sin(t * 3 - time * .26);
    const ripple = Math.exp(-.65 * ((p.x - mx * 4) ** 2 + (p.y - my * 4) ** 2));
    const field = pointer.force * ripple;
    const width = (.78 + .16 * Math.cos(t * 3 - time * .35)) * (1 + field * .44 + pointer.pulse * .24);
    return { p, n, b, width, cos: Math.cos(twist), sin: Math.sin(twist), field };
  });

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size * .5, size * .49);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
  const colors = dark ? ["#6888ef", "#93b5ff", "#bbd7ff", "#eef5ff"] : ["#414b7e", "#4664b1", "#2d4e8a", "#1f305c"];
  const bright = dark ? "#dbedff" : "#1f3b76";
  const span = 12;
  const count = size < 520 ? 74 : bundle;
  const px = Math.max(.78, size / 720);
  const x = new Float32Array(steps + 1);
  const y = new Float32Array(steps + 1);
  const depth = new Float32Array(steps + 1);

  for (let f = 0; f < count; f++) {
    const a = f / count * tau;
    const thin = f % 9 !== 0;
    const radius = (thin ? 1 : 1.09) + .044 * Math.sin(f * 17);
    const ca = Math.cos(a) * radius;
    const sa = Math.sin(a) * radius;
    // Reuse projection buffers for all the strands in this frame.
    for (let i = 0; i <= steps; i++) {
      const {p, n, b, width, cos, sin} = samples[i];
      const v = width * (ca * cos - sa * sin);
      const w = width * .58 * (sa * cos + ca * sin);
      depth[i] = p.z + n.z * v + b.z * w;
      const k = scale * (1 + .042 * depth[i]);
      x[i] = (p.x + v * n.x + w * b.x) * k;
      y[i] = (p.y + v * n.y + w * b.y) * k;
    }

    ctx.lineWidth = px * (thin ? .74 : 1.1);
    for (let j = 0; j < steps; j += span) {
      const mid = j + span / 2;
      const light = .5 + .5 * Math.cos(a * 2 + mid * tau * 3 / steps - time * .35);
      const forward = Math.max(.08, .49 + .27 * depth[mid]);
      const intensity = .04 + forward * (.135 + .66 * light ** 2) + samples[mid].field * .4;
      ctx.globalAlpha = Math.min(1, intensity * (thin ? .8 : .58) * (dark ? 1 : 1.4));
      ctx.strokeStyle = colors[Math.min(3, Math.floor(intensity * 4.5))];
      ctx.beginPath();
      ctx.moveTo(x[j], y[j]);
      for (let i = j + 1; i <= j + span; i++) ctx.lineTo(x[i], y[i]);
      ctx.stroke();
    }
    // Tiny glints sweep along different fibres with the pointer, without
    // adding an independent, unrelated particle layer to the page.
    ctx.fillStyle = bright;
    for (let g = 0; g < 3; g++) {
      const pos = steps * ((f * .61803 + time * (.022 + (f % 5) * .0015) + .381 * g) % 1);
      const i = Math.floor(pos), d = pos - i;
      ctx.globalAlpha = Math.min(1, Math.max(.09, .42 + .22 * depth[i] + .5 * samples[i].field));
      ctx.beginPath();
      ctx.arc(x[i] + d * (x[i+1]-x[i]), y[i] + d * (y[i+1]-y[i]), px * (f % 6 === 0 ? 1.65 : .85), 0, tau);
      ctx.fill();
    }
  }
  ctx.restore();
}

export default function Thread({ dark }: { dark: boolean }) {
  const element = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const seconds = useRef(0);
  useEffect(() => {
    const canvas = element.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, force: 0, pulse: 0 };
    const target = {x: 0, y: 0, force: 0};
    let frame = 0, last = 0, size = 0, visible = true;
    const paint = () => draw(ctx, size, seconds.current, dark, pointer);
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / 32) return;
      const dt = Math.min(.06, (now - last) / 1000);
      last = now;
      seconds.current += dt;
      const rate = 1 - Math.exp(-5 * dt);
      pointer.x += (target.x - pointer.x) * rate;
      pointer.y += (target.y - pointer.y) * rate;
      pointer.force += (target.force - pointer.force) * rate;
      pointer.pulse *= Math.exp(-3 * dt);
      paint();
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) {
        paint();
        if (!paused && !motion.matches) frame = requestAnimationFrame(tick);
      }
    }
    const resize = new ResizeObserver(() => {
      size = canvas.clientWidth;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = canvas.height = Math.ceil(size * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const track = (event: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      target.x = 2 * (event.clientX - r.left) / r.width - 1;
      target.y = 2 * (event.clientY - r.top) / r.height - 1;
      target.force = 1;
    };
    const leave = () => { target.force = 0; };
    const touch = (event: PointerEvent) => { track(event); pointer.pulse = 1; };
    canvas.addEventListener("pointermove", track);
    canvas.addEventListener("pointerdown", touch);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointercancel", leave);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    resize.observe(canvas);
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      canvas.removeEventListener("pointermove", track);
      canvas.removeEventListener("pointerdown", touch);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [dark, paused]);

  return (
    <div className={s.art}>
      <canvas ref={element} aria-hidden="true" />
      <button type="button" aria-label={paused ? "Play artwork" : "Pause artwork"} className={s.pause} onClick={() => setPaused(!paused)}>
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{paused
          ? <path d="M4 2.5 13 8l-9 5.5z" /> : <path d="M4 3h2.4v10H4zm5.6 0H12v10H9.6z" />}</svg>
      </button>
    </div>
  );
}

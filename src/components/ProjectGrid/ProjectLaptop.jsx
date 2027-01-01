import { memo, useEffect, useRef, useState } from "react";

const HOME = -0.44;
const clamp = (v, limit) => Math.min(limit, Math.max(-limit, v));

const Wave = memo(function Wave() {
  return (
    <svg className="pg-wave" viewBox="0 0 720 345" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="pg-ribbon">
          <stop offset="0" stopColor="var(--pg-hue)" stopOpacity="0" />
          <stop offset=".22" stopColor="var(--pg-hue)" />
          <stop offset=".52" stopColor="#7affff" />
          <stop offset=".91" stopColor="var(--pg-hue)" />
          <stop offset="1" stopColor="var(--pg-hue)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#pg-ribbon)" strokeWidth=".8">
        {Array.from({ length: 32 }, (_, i) => (
          <path key={i} strokeOpacity={0.16 + 0.32 * Math.sin(i / 9)}
            d={`M0 ${160+i*3} C130 ${340-i*2} 200 ${12+i*6} 335 ${148+i*4} S580 ${270-i*8} 720 ${15+i*8}`} />
        ))}
      </g>
    </svg>
  );
});

export default function ProjectLaptop({ screen, accent, preview }) {
  const canvas = useRef(null);
  const image = useRef(null);
  const laptop = useRef(null);
  const drag = useRef(null);
  const pose = useRef({ yaw: HOME, pitch: 0 });
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "400px" });
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let disposed = false;
    import("./laptop").then(({ createLaptop }) => {
      if (disposed) return;
      laptop.current = createLaptop(canvas.current, () => {
        setReady(true);
        setFallback(false);
      }, () => {
        setReady(false);
        setFallback(true);
      });
      if (image.current?.naturalWidth) {
        laptop.current.show(image.current, image.current.dataset.accent);
      }
    }).catch(() => {
      // The original screenshot remains available on browsers without WebGL.
      if (!disposed) setFallback(true);
    });
    return () => {
      disposed = true;
      laptop.current?.dispose();
      laptop.current = null;
    };
  }, [visible]);

  function home() {
    pose.current = { yaw: HOME, pitch: 0 };
    laptop.current?.move(HOME, 0);
  }

  function begin(e) {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ...pose.current, moved: false };
  }

  function move(e) {
    const start = drag.current;
    const box = e.currentTarget.getBoundingClientRect();
    if (start && e.isPrimary && e.buttons) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < 5) return;
      start.moved = true;
      const yaw = clamp(start.yaw + (dx / box.width) * 2.8, 1.12);
      const pitch = clamp(start.pitch + (dy / box.height) * 0.75, 0.18);
      pose.current = { yaw, pitch };
      laptop.current?.move(yaw, pitch);
    } else if (e.pointerType === "mouse" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      laptop.current?.move(pose.current.yaw + x * 0.28, pose.current.pitch + y * 0.18);
    }
  }

  return (
    <button
      type="button"
      className="pg-stage"
      data-ready={ready}
      aria-label={"Enlarge " + screen.title + ". Use left and right arrows to rotate, Home to reset."}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerCancel={() => { drag.current = null; }}
      onPointerLeave={() => laptop.current?.move(pose.current.yaw, pose.current.pitch)}
      onLostPointerCapture={() => { if (!drag.current?.moved) drag.current = null; }}
      onClick={(e) => {
        if (!e.detail || !drag.current?.moved) preview();
        drag.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === "Home") { e.preventDefault(); home(); }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          const yaw = clamp(pose.current.yaw + (e.key === "ArrowRight" ? 0.2 : -0.2), 1.12);
          pose.current.yaw = yaw;
          laptop.current?.move(yaw, pose.current.pitch);
        }
      }}
    >
      <Wave />
      <span className="pg-halo" aria-hidden="true" />
      <canvas ref={canvas} aria-hidden="true" />
      {fallback && <img className="pg-poster" src={screen.poster} alt="" draggable="false" />}
      <img
        className="pg-original" ref={image} key={screen.image} alt={screen.alt} src={screen.image}
        data-accent={accent} loading="lazy" draggable="false" decoding="async"
        onLoad={(e) => { home(); laptop.current?.show(e.currentTarget, accent); }}
      />
    </button>
  );
}

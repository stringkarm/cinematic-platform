import React, { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUp } from 'lucide-react';

const INTERACTIVE_SELECTOR = 'button, a, [role="button"], .glass-pill, .glass-card';

/* -------------------------------------------------------------------------- */
/*  Global click ripple — non-invasive overlay clipped to the clicked element  */
/* -------------------------------------------------------------------------- */
export const ClickRipple: React.FC = () => {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = (e.target as HTMLElement | null)?.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!target || target.closest('canvas') || (target as HTMLButtonElement).disabled) return;

      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const host = document.createElement('span');
      host.className = 'ripple-host';
      host.style.left = `${rect.left}px`;
      host.style.top = `${rect.top}px`;
      host.style.width = `${rect.width}px`;
      host.style.height = `${rect.height}px`;
      host.style.borderRadius = getComputedStyle(target).borderRadius || '9999px';

      const size = Math.max(rect.width, rect.height) * 2.4;
      const dot = document.createElement('span');
      dot.className = 'ripple-dot';
      dot.style.left = `${e.clientX - rect.left}px`;
      dot.style.top = `${e.clientY - rect.top}px`;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;

      host.appendChild(dot);
      document.body.appendChild(host);
      window.setTimeout(() => host.remove(), 750);
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  return null;
};

/* -------------------------------------------------------------------------- */
/*  Cursor spotlight — feeds --mx/--my into whichever glass surface is hovered */
/* -------------------------------------------------------------------------- */
export const GlassSpotlight: React.FC = () => {
  useEffect(() => {
    let frame = 0;
    let lastEvent: PointerEvent | null = null;

    const update = () => {
      frame = 0;
      if (!lastEvent) return;
      const el = (lastEvent.target as HTMLElement | null)?.closest('.glass-panel, .glass-card') as HTMLElement | null;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${lastEvent.clientX - rect.left}px`);
      el.style.setProperty('--my', `${lastEvent.clientY - rect.top}px`);
    };

    const onMove = (e: PointerEvent) => {
      lastEvent = e;
      if (!frame) frame = requestAnimationFrame(update);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
};

/* -------------------------------------------------------------------------- */
/*  Scroll progress bar                                                        */
/* -------------------------------------------------------------------------- */
export const ScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });

  return (
    <motion.div
      style={{ scaleX }}
      className="no-print fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-[#E50914] via-[#FF4048] to-[#D6A84F] shadow-[0_0_14px_rgba(229,9,20,0.7)]"
    />
  );
};

/* -------------------------------------------------------------------------- */
/*  Ambient background: drifting light blobs with scroll + pointer parallax    */
/* -------------------------------------------------------------------------- */
export const AmbientBackground: React.FC = () => {
  const { scrollY } = useScroll();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 30, damping: 20 });
  const sy = useSpring(py, { stiffness: 30, damping: 20 });

  const y1 = useTransform(scrollY, [0, 3000], [0, -260]);
  const y2 = useTransform(scrollY, [0, 3000], [0, 180]);
  const y3 = useTransform(scrollY, [0, 3000], [0, -120]);
  const x1 = useTransform(sx, (v) => v * 40);
  const x2 = useTransform(sx, (v) => v * -30);
  const yy1 = useTransform(sy, (v) => v * 30);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      px.set(e.clientX / window.innerWidth - 0.5);
      py.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [px, py]);

  return (
    <div className="ambient-bg" aria-hidden>
      <motion.div style={{ y: y1, x: x1 }} className="absolute inset-0">
        <motion.div
          animate={{ scale: [1, 1.15, 1], rotate: [0, 20, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="ambient-blob left-[-10%] top-[-10%] h-[55vw] w-[55vw] bg-[#E50914]/35"
        />
      </motion.div>
      <motion.div style={{ y: y2, x: x2 }} className="absolute inset-0">
        <motion.div
          animate={{ scale: [1.1, 0.95, 1.1], x: [0, -40, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="ambient-blob right-[-15%] top-[5%] h-[45vw] w-[45vw] bg-[#2563EB]/25"
        />
      </motion.div>
      <motion.div style={{ y: y3, translateY: yy1 }} className="absolute inset-0">
        <motion.div
          animate={{ scale: [1, 1.2, 1], y: [0, -30, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
          className="ambient-blob bottom-[-20%] left-[30%] h-[50vw] w-[50vw] bg-[#D6A84F]/20"
        />
      </motion.div>
      <div className="ambient-grain" />
      <div className="ambient-vignette" />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Back to top                                                                */
/* -------------------------------------------------------------------------- */
export const BackToTop: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          whileHover={{ scale: 1.1, y: -3 }}
          whileTap={{ scale: 0.88 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title="Back to top"
          className="glass-pill no-print fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full text-white cursor-pointer"
        >
          <ArrowUp className="h-5 w-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};

/* -------------------------------------------------------------------------- */
/*  Scroll reveal wrapper                                                      */
/* -------------------------------------------------------------------------- */
interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}

export const Reveal: React.FC<RevealProps> = ({ children, delay = 0, className, y = 40 }) => (
  <motion.div
    initial={{ opacity: 0, y, scale: 0.98 }}
    whileInView={{ opacity: 1, y: 0, scale: 1 }}
    viewport={{ once: true, margin: '-80px' }}
    transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

/* -------------------------------------------------------------------------- */
/*  3D tilt card (pointer-driven) with spring physics                          */
/* -------------------------------------------------------------------------- */
interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  max?: number;
  delay?: number;
}

export const TiltCard: React.FC<TiltCardProps> = ({ children, className, max = 7, delay = 0, ...rest }) => {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 220, damping: 18 });
  const sry = useSpring(ry, { stiffness: 220, damping: 18 });

  return (
    <motion.div
      {...(rest as object)}
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 1000 }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        ry.set(nx * max * 2);
        rx.set(-ny * max * 2);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

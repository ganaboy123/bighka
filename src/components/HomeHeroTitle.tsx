import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play } from 'lucide-react';
import RotatingTextSource from './RotatingText.jsx';
import './HomeHeroTitle.css';

interface RotatingHandle { jumpTo: (index: number) => void }
interface RotatingProps {
  ref?: React.Ref<RotatingHandle>;
  texts: string[]; auto: boolean; effect: string; direction: string;
  highlight?: boolean; highlightColor?: string; staggerDuration: number;
  staggerFrom: string; blur: number; mainClassName?: string; splitLevelClassName: string;
}
const RotatingText = RotatingTextSource as unknown as ComponentType<RotatingProps>;
const firstLine = ['Harrison', 'Creative'];
const creativeWords = ['thinking', 'coding', 'components'];
const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribeMotion(callback: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const letterMotion = {
  auto: false, effect: 'slide', direction: 'down', staggerDuration: .025,
  staggerFrom: 'first', blur: 4, splitLevelClassName: 'hero-title-word-mask'
};
const spring = { type: 'spring' as const, damping: 25, stiffness: 300 };

export default function HomeHeroTitle({ heading, controls }: { heading: HTMLElement; controls: HTMLElement | null }) {
  const reduced = useSyncExternalStore(subscribeMotion, () => matchMedia(motionQuery).matches, () => false);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(false);
  const [fontSize, setFontSize] = useState<number>();
  const top = useRef<RotatingHandle>(null);
  const word = useRef<RotatingHandle>(null);
  const visual = useRef<HTMLSpanElement>(null);
  const named = step === 0 || reduced;

  useEffect(() => {
    let onscreen = false;
    const update = () => setAvailable(onscreen && !document.hidden && !document.body.classList.contains('is-loading'));
    const intersection = new IntersectionObserver(([entry]) => { onscreen = entry.isIntersecting; update(); });
    intersection.observe(heading);
    const loader = new MutationObserver(update);
    loader.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', update);
    return () => { intersection.disconnect(); loader.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, [heading]);

  useLayoutEffect(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;
    let active = true;
    const fit = () => {
      if (!active) return;
      const style = getComputedStyle(heading);
      const base = parseFloat(style.fontSize);
      context.font = `${style.fontWeight} ${base}px ${style.fontFamily}`;
      const tracking = parseFloat(style.letterSpacing) || 0;
      const measure = (text: string) => context.measureText(text).width + (text.length - 1) * tracking;
      const widest = Math.max(measure('Harrison'), measure('Appiah.'), measure('Creative'), measure('components') + .56 * base + 2);
      setFontSize(Math.min(base, base * heading.clientWidth / widest));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(heading);
    document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => { active = false; observer.disconnect(); window.removeEventListener('resize', fit); };
  }, [heading]);

  useEffect(() => {
    if (!available || paused || reduced) return;
    const timer = setTimeout(() => setStep(value => (value + 1) % 4), step === 0 ? 3200 : 2600);
    return () => clearTimeout(timer);
  }, [available, paused, reduced, step]);

  useLayoutEffect(() => {
    top.current?.jumpTo(named ? 0 : 1);
    if (!named) word.current?.jumpTo(step - 1);
  }, [named, step]);

  const MotionIcon = paused ? Play : Pause;
  return <>
    <span ref={visual} className="hero-title-visual" aria-hidden="true"
      data-title-step={named ? 'name' : creativeWords[step - 1]}
      data-title-motion={reduced ? 'reduced' : paused ? 'paused' : available ? 'playing' : 'waiting'}
      style={fontSize ? { fontSize: `${fontSize}px` } as CSSProperties : undefined}>
      <span className="hero-title-row">
        {reduced ? <span>Harrison</span> : <RotatingText ref={top} texts={firstLine} {...letterMotion} />}
      </span>
      <span className="hero-title-row hero-title-second">
        <AnimatePresence initial={false} mode="wait">
          <motion.span key={named ? 'name' : 'creative'} className="hero-title-state"
            initial={reduced ? false : { y: '-100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { y: '120%', opacity: 0 }} transition={spring}>
            {named ? <span className="outlined">Appiah<span className="violet-dot">.</span></span>
              : <RotatingText ref={word} texts={creativeWords} {...letterMotion} highlight highlightColor="#a855f7" />}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
    {controls && !reduced && createPortal(<button type="button" className="hero-title-toggle"
      aria-label={paused ? 'Resume headline animation' : 'Pause headline animation'} aria-pressed={paused}
      title={paused ? 'Resume headline animation' : 'Pause headline animation'} onClick={() => setPaused(value => !value)}>
      <MotionIcon size={16} aria-hidden="true" />
    </button>, controls)}
  </>;
}

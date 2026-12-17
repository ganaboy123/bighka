import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { SiReact, SiGit, SiTailwindcss, SiNodedotjs, SiHtml5, SiCss, SiJavascript, SiTypescript, SiVite } from 'react-icons/si';
import LogoLoopSource from './LogoLoop.jsx';
import './HomeTechStack.css';

export const technologyIcons = {
  react: { Icon: SiReact, color: '#61dafb' },
  git: { Icon: SiGit, color: '#f05032' },
  tailwind: { Icon: SiTailwindcss, color: '#38bdf8' },
  node: { Icon: SiNodedotjs, color: '#5fa04e' },
  html: { Icon: SiHtml5, color: '#e34f26' },
  css: { Icon: SiCss, color: '#663399' },
  javascript: { Icon: SiJavascript, color: '#f7df1e' },
  typescript: { Icon: SiTypescript, color: '#3178c6' },
  vite: { Icon: SiVite, color: '#a855f7' }
};

export interface Technology {
  key: keyof typeof technologyIcons;
  title: string;
}

interface LogoLoopProps {
  logos: { node: ReactNode; title: string }[];
  speed: number;
  paused: boolean;
  direction: string;
  logoHeight: number;
  gap: number;
  tiltX: number;
  tiltY: number;
  pauseOnHover: boolean;
  labels: string;
  scaleOnHover: boolean;
  fadeOut: boolean;
  fadeOutWidth: number;
  intro: boolean;
  draggable: boolean;
  ariaLabel: string;
}

const LogoLoop = LogoLoopSource as unknown as ComponentType<LogoLoopProps>;
const mobileQuery = '(max-width: 680px)';
const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribe(query: string, callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const subscribeMobile = (callback: () => void) => subscribe(mobileQuery, callback);
const subscribeMotion = (callback: () => void) => subscribe(motionQuery, callback);

export default function HomeTechStack({ technologies }: { technologies: Technology[] }) {
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches, () => false);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [paused, setPaused] = useState(false);
  const loopRef = useRef<HTMLDivElement>(null);
  const [headingMask, setHeadingMask] = useState<string>();
  useEffect(() => {
    if (reduced) return;
    const loop = loopRef.current;
    const heading = loop?.closest('.home-tech-stack')?.querySelector<HTMLHeadingElement>('h2');
    if (!loop || !heading) return;
    let active = true;
    const mask = document.createElement('canvas');
    const context = mask.getContext('2d');
    if (!context) return;
    const measure = () => {
      if (!active) return;
      const lane = loop.getBoundingClientRect();
      const text = heading.getBoundingClientRect();
      if (!lane.width || !lane.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      mask.width = Math.ceil(lane.width * dpr);
      mask.height = Math.ceil(lane.height * dpr);
      context.scale(dpr, dpr);
      context.fillStyle = '#fff';
      context.fillRect(0, 0, lane.width, lane.height);
      const x = text.left - lane.left;
      // The heading acts as a wall: the entire logo disappears as it crosses this area.
      context.clearRect(x - 12, 0, text.width + 24, lane.height);
      setHeadingMask(mask.toDataURL());
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(loop);
    observer.observe(heading);
    document.fonts.ready.then(measure);
    return () => { active = false; observer.disconnect(); };
  }, [mobile, reduced]);
  const logos = useMemo(() => technologies.map(({ key, title }) => {
    const { Icon } = technologyIcons[key];
    return { node: <Icon aria-hidden="true" />, title };
  }), [technologies]);
  const MotionIcon = paused ? Play : Pause;

  return <div className="home-stack-motion" data-stack-preset={reduced ? 'still' : 'flat'}>
    <div className="home-stack-loop" ref={loopRef} data-mask-ready={reduced || Boolean(headingMask)}
      style={!reduced && headingMask ? { maskImage: `url(${headingMask})`, WebkitMaskImage: `url(${headingMask})` } as CSSProperties : undefined}>
      {reduced ? <ul className="home-stack-still" aria-label="Technology stack">
        {technologies.map(({ key, title }) => {
          const { Icon } = technologyIcons[key];
          return <li key={key}><Icon style={{ color: 'var(--scene-secondary)' }} aria-hidden="true" /><span>{title}</span></li>;
        })}
      </ul> : <LogoLoop logos={logos} direction="left" speed={mobile ? 45 : 70}
        paused={paused} logoHeight={mobile ? 64 : 86} gap={mobile ? 40 : 72}
        tiltX={0} tiltY={0} labels="below" pauseOnHover={false} scaleOnHover={false}
        fadeOut={false} fadeOutWidth={0} intro={false} draggable ariaLabel="Technology stack" />}
    </div>
    {!reduced && <div className="home-stack-controls">
      <button className="tech-stack-toggle" type="button"
        aria-label={paused ? 'Resume tech stack animation' : 'Pause tech stack animation'}
        aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        <MotionIcon size={16} aria-hidden="true" />
        <span>{paused ? 'Resume animation' : 'Pause animation'}</span>
      </button>
    </div>}
  </div>;
}

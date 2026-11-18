import { useMemo, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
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
  logos: { node: ReactNode; title: string; hoverColor: string }[];
  speed: number;
  paused: boolean;
  direction: string;
  logoHeight: number;
  gap: number;
  tiltX: number;
  tiltY: number;
  labels: string;
  hoverSpeed: number;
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
  const logos = useMemo(() => technologies.map(({ key, title }) => {
    const { Icon, color } = technologyIcons[key];
    return { node: <Icon aria-hidden="true" />, title, hoverColor: color };
  }), [technologies]);
  const MotionIcon = paused ? Play : Pause;

  return <div className="home-stack-motion" data-stack-preset={reduced ? 'still' : 'perspective'}>
    <div className="home-stack-loop">
      {reduced ? <ul className="home-stack-still" aria-label="Technology stack">
        {technologies.map(({ key, title }) => {
          const { Icon } = technologyIcons[key];
          return <li key={key}><Icon aria-hidden="true" /><span>{title}</span></li>;
        })}
      </ul> : <LogoLoop logos={logos} direction="left" speed={mobile ? 45 : 70}
        paused={paused} logoHeight={mobile ? 36 : 46} gap={mobile ? 34 : 52}
        tiltX={6} tiltY={-32} labels="below" hoverSpeed={0} scaleOnHover={false}
        fadeOut fadeOutWidth={0.1} intro={false} draggable ariaLabel="Technology stack" />}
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

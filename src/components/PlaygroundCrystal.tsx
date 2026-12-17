import { useState, useSyncExternalStore, type ComponentType } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play } from 'lucide-react';
import CrystalizedBallSource from './CrystalizedBall.jsx';
import './PlaygroundCrystal.css';

interface BallProps {
  preset: string; color: string; theme: 'light' | 'dark'; size: number;
  crackle: number; fill: number; interactive: boolean; hoverStrength: number;
  strands: number; flares: number; glow: number; sparks: number; particleCount: number;
  motion: string; depth: number; sway: number; twinkle: number; haze: number;
  intro: boolean; paused: boolean; speed: number;
}
const CrystalizedBall = CrystalizedBallSource as unknown as ComponentType<BallProps>;
const motionQuery = '(prefers-reduced-motion: reduce)';
const mobileQuery = '(max-width: 680px)';
function subscribeMedia(query: string, callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const subscribeMotion = (callback: () => void) => subscribeMedia(motionQuery, callback);
const subscribeMobile = (callback: () => void) => subscribeMedia(mobileQuery, callback);
function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export default function PlaygroundCrystal({ controls }: { controls: HTMLElement | null }) {
  const reduced = useSyncExternalStore(subscribeMotion, () => matchMedia(motionQuery).matches, () => false);
  const mobile = useSyncExternalStore(subscribeMobile, () => matchMedia(mobileQuery).matches, () => false);
  const light = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === 'light', () => false);
  const [paused, setPaused] = useState(false);
  const MotionIcon = paused ? Play : Pause;
  return <div className="playground-crystal" data-theme={light ? 'light' : 'dark'}
    data-motion={reduced ? 'reduced' : paused ? 'paused' : 'playing'}>
    <div className="crystal-fallback" aria-hidden="true" />
    <CrystalizedBall key={String(reduced)} preset="solar" color="#06b6d4" theme={light ? 'light' : 'dark'}
      size={0.72} crackle={1} fill={1} interactive={!reduced} hoverStrength={1}
      strands={8} flares={0.5} glow={1.5} sparks={0.6} particleCount={mobile ? 6000 : 12000}
      motion="orbit" depth={0.35} sway={1} twinkle={0.7} haze={0.08}
      speed={0.8} intro={!reduced} paused={paused || reduced} />
    {controls && createPortal(<button type="button" className="pill-link crystal-toggle"
      aria-label={reduced ? 'Crystalized Ball motion reduced' : paused ? 'Resume Crystalized Ball animation' : 'Pause Crystalized Ball animation'}
      aria-pressed={paused || reduced} disabled={reduced} onClick={() => setPaused(value => !value)}>
      <MotionIcon size={16} aria-hidden="true" /><span>{reduced ? 'Motion reduced' : paused ? 'Resume ball' : 'Pause ball'}</span>
    </button>, controls)}
  </div>;
}

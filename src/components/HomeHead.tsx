import type { ComponentType } from 'react';
import DitherVeilSource from './DitherVeil.jsx';
import headImage from '../../assets/head/chrome-head.png';
import './HomeHead.css';

interface VeilProps {
  src: string; fit: string; pattern: string; pixelSize: number; levels: number;
  inkColor: string; paperColor: string; contrast: number; brightness: number;
  revealRadius: number; softness: number; linger: number; rimColor: string;
  rim: number; wander: boolean; clickBurst: boolean; transparent: boolean;
  paused: boolean; dpr: number;
}
const DitherVeil = DitherVeilSource as unknown as ComponentType<VeilProps>;

export default function HomeHead({ light, still, mobile }: { light: boolean; still: boolean; mobile: boolean }) {
  return <div className="home-head" data-head-paused={String(still)}>
    <div className="home-head-ground" aria-hidden="true" />
    <div className="home-head-character">
      <img className="home-head-fallback" src={headImage} alt="" aria-hidden="true" />
      <DitherVeil src={headImage} fit="contain" pattern="floyd"
        pixelSize={2} levels={2} contrast={1.15} brightness={0}
        inkColor={light ? '#17121e' : '#120f17'} paperColor="#f4f1ea"
        revealRadius={mobile ? 120 : 200} softness={0.6} linger={1}
        rimColor="#f4f1ea" rim={0}
        wander={false} clickBurst transparent paused={still} dpr={mobile ? 1 : 1.25} />
    </div>
  </div>;
}

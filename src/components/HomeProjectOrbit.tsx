import { useMemo, useState, useSyncExternalStore, type ComponentType } from 'react';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import OrbitImagesSource from './OrbitImages.jsx';
import './HomeProjectOrbit.css';

export interface ProjectVisual {
  src: string;
  alt: string;
  href: string;
  label: string;
  description: string;
  category: string;
  duplicate?: boolean;
}

interface OrbitProps {
  images: ProjectVisual[];
  shape: string;
  radius: number;
  circular: boolean;
  perspective: number;
  tilt: number;
  itemSize: number;
  depth: number;
  rotation: number;
  direction: string;
  duration: number;
  itemRadius: number;
  shadow: number;
  hoverScale: number;
  hoverSpeed: number;
  showPath: boolean;
  paused: boolean;
  intro: boolean;
  draggable: boolean;
  clickToFront: boolean;
}

const OrbitImages = OrbitImagesSource as unknown as ComponentType<OrbitProps>;
const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribe(query: string, callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const subscribeMotion = (callback: () => void) => subscribe(motionQuery, callback);

export default function HomeProjectOrbit({ projects }: { projects: ProjectVisual[] }) {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [userPaused, setUserPaused] = useState(false);
  const paused = userPaused || reduced;
  const MotionIcon = paused ? Play : Pause;
  // Repeat the real projects to keep the ring filled through every turn.
  const images = useMemo(() => Array.from({ length: 3 }, (_, copy) =>
    projects.map(project => copy ? { ...project, duplicate: true } : project)
  ).flat(), [projects]);

  return <div className="home-project-orbit">
    <div className="project-orbit-stage" role="region" aria-label="Featured project carousel">
      <OrbitImages images={images} shape="circle" circular radius={340}
        perspective={1400} tilt={4} itemSize={150} depth={0.85}
        rotation={0} direction="reverse" duration={36} itemRadius={12} shadow={0.25}
        hoverScale={1.04} hoverSpeed={0} showPath={false}
        paused={paused} intro={false} draggable clickToFront={false} />
    </div>
    <div className="project-orbit-controls">
      <p>Drag to explore. Select a project to open it.</p>
      <button type="button" className="project-orbit-toggle"
        aria-label={reduced ? 'Project carousel paused for reduced motion' : paused ? 'Resume project carousel' : 'Pause project carousel'}
        aria-pressed={paused} disabled={reduced}
        onClick={() => setUserPaused(value => !value)}>
        <MotionIcon size={16} aria-hidden="true" />
        <span>{reduced ? 'Carousel paused' : paused ? 'Resume carousel' : 'Pause carousel'}</span>
      </button>
    </div>
    <div className="orbit-project-index">
      {projects.map(project => <a key={project.href} href={project.href} className="orbit-project-summary">
        <div><h3>{project.label}</h3><ArrowUpRight size={16} aria-hidden="true" /></div>
        <p>{project.description}</p>
        <span>{project.category}</span>
      </a>)}
    </div>
  </div>;
}

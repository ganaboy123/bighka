import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, FolderClosed, FolderOpen } from 'lucide-react';
import FolderSource from './Folder.jsx';
import './HomeProjectFolder.css';

export interface ProjectVisual {
  src: string;
  alt: string;
  href: string;
  label: string;
  description: string;
  category: string;
}

interface FolderPage {
  title: string;
  content: ReactNode;
}

interface FolderProps {
  items: FolderPage[];
  label: string;
  mode: 'flap' | 'book';
  variant: 'solid' | 'glass' | 'matte';
  layout: 'spread' | 'stack' | 'row';
  pageColumns: number;
  color: string;
  paperColor: string;
  size: number;
  openOn: 'click' | 'hover';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onItemClick: (item: FolderPage, index: number) => void;
  draggable: boolean;
  zoomOnClick: boolean;
  peek: boolean;
  intro: boolean;
  tilt: number;
  speed: number;
  bounce: number;
  closeOnOutsideClick: boolean;
  theme: 'dark' | 'light';
}

const Folder = FolderSource as unknown as ComponentType<FolderProps>;
const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export default function HomeProjectFolder({ projects }: { projects: ProjectVisual[] }) {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const light = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === 'light', () => false);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(0.5);
  const [pageColumns, setPageColumns] = useState(4);
  const stageRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const folderId = useId();
  const hintId = useId();
  const ToggleIcon = open ? FolderOpen : FolderClosed;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // Two rows keep phone previews readable; leave room for the spread and tilt.
    const measure = () => {
      const narrow = window.matchMedia('(max-width: 680px)').matches;
      setPageColumns(narrow ? 2 : 4);
      setSize(Math.min(1.9, Math.max(0.3, stage.clientWidth / (224 * (narrow ? 1.65 : 2.65)))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: PointerEvent) => {
      if (!displayRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const focusInside = displayRef.current?.contains(document.activeElement);
      setOpen(false);
      if (focusInside) toggleRef.current?.focus();
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  const pages = useMemo(() => projects.map(project => ({
    title: project.label,
    content: <figure className="project-folder-page">
      <img src={project.src} alt={project.alt} loading="lazy" decoding="async" draggable={false} />
      <figcaption><span>{project.label}</span><ArrowUpRight size={14} aria-hidden="true" /></figcaption>
    </figure>
  })), [projects]);

  return <div className="home-project-folder">
    <div className="project-folder-display" ref={displayRef}>
      <div id={folderId} ref={stageRef} className="project-folder-stage" role="region"
        aria-label="Featured project folder" aria-describedby={hintId}
        style={{ '--project-folder-scale': size, '--project-folder-top': `${92 + 160 * (Math.ceil(projects.length / pageColumns) - 1)}px` } as CSSProperties}>
        <Folder items={pages} label="Selected work" mode="flap" variant="solid" layout="spread" pageColumns={pageColumns}
          color="#7954f6" paperColor="#f5f3ee" size={size} openOn="click"
          open={open} onOpenChange={setOpen}
          onItemClick={(_, index) => window.location.assign(projects[index].href)}
          draggable={false} zoomOnClick={false} peek={!reduced} intro={!reduced}
          tilt={reduced ? 0 : 0.3} speed={0.75} bounce={0.25}
          closeOnOutsideClick={false} theme={light ? 'light' : 'dark'} />
      </div>
      <div className="project-folder-controls">
        <p id={hintId}>{open ? 'Select an image to explore its project.' : 'Open the folder to explore the projects inside.'}</p>
        <button ref={toggleRef} type="button" className="project-folder-toggle"
          aria-expanded={open} aria-controls={folderId}
          onClick={() => setOpen(value => !value)}>
          <ToggleIcon size={16} aria-hidden="true" />
          <span>{open ? 'Close folder' : 'Open folder'}</span>
        </button>
      </div>
    </div>
    <div className="folder-project-index">
      {projects.map(project => <a key={project.href} href={project.href} className="folder-project-summary">
        <div><h3>{project.label}</h3><ArrowUpRight size={16} aria-hidden="true" /></div>
        <p>{project.description}</p>
        <span>{project.category}</span>
      </a>)}
    </div>
  </div>;
}

import { createRoot } from 'react-dom/client';
import PlaygroundCrystal from './components/PlaygroundCrystal';

const host = document.querySelector<HTMLElement>('[data-crystalized-ball]');
if (host) {
  const controls = document.querySelector<HTMLElement>('[data-crystal-controls]');
  controls?.replaceChildren();
  createRoot(host).render(<PlaygroundCrystal controls={controls} />);
}

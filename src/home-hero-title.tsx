import { createRoot } from 'react-dom/client';
import HomeHeroTitle from './components/HomeHeroTitle';

const heading = document.querySelector<HTMLElement>('[data-home-hero-title]');
if (heading) {
  const controls = document.querySelector<HTMLElement>('[data-home-hero-title-controls]');
  createRoot(heading).render(<HomeHeroTitle heading={heading} controls={controls} />);
}

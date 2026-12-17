import { createRoot } from 'react-dom/client';
import HomeProjectFolder, { type ProjectVisual } from './components/HomeProjectFolder';

const host = document.querySelector<HTMLElement>('[data-home-project-folder]');
if (host) {
  // The existing homepage content remains the single source for images and project details.
  const projects = Array.from(host.querySelectorAll<HTMLAnchorElement>('.home-project'))
    .map((card): ProjectVisual | null => {
      const image = card.querySelector<HTMLImageElement>('img');
      if (!image) return null;
      const source = new URL(image.src);
      source.searchParams.set('w', '720');
      return {
        src: source.href,
        alt: image.alt,
        href: card.getAttribute('href') || 'projects.html',
        label: card.querySelector('h3')?.textContent?.trim() || image.alt,
        description: card.querySelector('.project-caption p')?.textContent?.trim() || '',
        category: card.querySelector('.project-caption > span')?.textContent?.trim() || ''
      };
    }).filter((project): project is ProjectVisual => project !== null);
  if (projects.length) createRoot(host).render(<HomeProjectFolder projects={projects} />);
}

import { createRoot } from 'react-dom/client';
import HomeTechStack, { technologyIcons, type Technology } from './components/HomeTechStack';

const host = document.querySelector<HTMLElement>('[data-home-tech-stack]');
if (host) {
  // The visible HTML fallback is also the source of the confirmed skill names.
  const technologies = Array.from(host.querySelectorAll<HTMLElement>('[data-tech]'))
    .map((item): Technology | null => {
      const key = item.dataset.tech;
      if (!key || !(key in technologyIcons)) return null;
      return { key: key as Technology['key'], title: item.textContent?.trim() || key };
    }).filter((item): item is Technology => item !== null);
  if (technologies.length) createRoot(host).render(<HomeTechStack technologies={technologies} />);
}

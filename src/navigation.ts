export interface NavigationCard {
  label: string;
  description: string;
  links: { label: string; href: string }[];
}

// One menu shared by the header and footer on every portfolio page.
export const navigationCards: NavigationCard[] = [
  {
    label: 'About',
    description: 'The person, path and ideas behind the work.',
    links: [
      { label: 'Home', href: '/index.html' },
      { label: 'About', href: '/about.html' },
      { label: 'Journey', href: '/journey.html' }
    ]
  },
  {
    label: 'Projects',
    description: 'Software, interfaces and experiments.',
    links: [
      { label: 'Projects', href: '/projects.html' },
      { label: 'UI/UX Lab', href: '/lab.html' },
      { label: 'Playground', href: '/experiments.html' }
    ]
  },
  {
    label: 'Contact',
    description: 'Services, tools and ways to work together.',
    links: [
      { label: 'Services', href: '/services.html' },
      { label: 'Toolkit', href: '/technologies.html' },
      { label: 'Contact', href: '/contact.html' }
    ]
  }
];

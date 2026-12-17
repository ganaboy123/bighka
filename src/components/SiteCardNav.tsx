import type { ComponentType, ReactNode } from 'react';
import CardNavSource from './CardNav.jsx';
import { navigationCards, type NavigationCard } from '../navigation';

interface CardNavProps {
  logo: ReactNode;
  logoAlt: string;
  logoHref: string;
  controls?: ReactNode;
  items: NavigationCard[];
  cta: { label: string; href: string };
  theme: string;
  cardEffect: string;
  openOn: string;
  surface: string;
  stagger: number;
  bounce: number;
  menuLabel: boolean;
  speed: number;
  cardHeight: number;
  maxWidth: number;
  intro: boolean;
  ariaLabel: string;
}
const CardNav = CardNavSource as unknown as ComponentType<CardNavProps>;

export default function SiteCardNav({ area, light, controls }: {
  area: 'header' | 'footer'; light: boolean; controls?: ReactNode;
}) {
  return <CardNav
    logo={<span className="card-nav-brand"><span className="card-nav-monogram" aria-hidden="true">HA</span><span><b>HARRISON APPIAH</b><small>CREATIVE TECHNOLOGIST</small></span></span>}
    logoAlt="Harrison Appiah home" logoHref="/index.html"
    items={navigationCards} cta={{ label: "Let's talk", href: '/contact.html' }}
    theme={light ? 'light' : 'dark'} controls={controls}
    cardEffect="fade" openOn="hover" surface="glass"
    stagger={0.12} bounce={0.47} menuLabel speed={1}
    cardHeight={176} maxWidth={800} intro
    ariaLabel={area === 'header' ? 'Main navigation' : 'Footer navigation'}
  />;
}

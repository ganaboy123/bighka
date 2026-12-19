import { lazy, Suspense, useEffect, useState, useSyncExternalStore, type ComponentType, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { Pause, Play, Sun, Moon } from 'lucide-react';
import GridScanSource from '@/components/GridScan.jsx';
import SiteCardNav from './components/SiteCardNav';
import ContactLinks from './components/ContactLinks';
import { backgroundProfiles, type BackgroundProfile } from './background-profiles';
import './styles/background-utilities.css';
import themeStylesheet from '../site-themes.css?url';

const GradientWaves = lazy(() => import('./components/GradientWaves'));
const Galaxy = lazy(() => import('./components/Galaxy'));
const Prism = lazy(() => import('./components/Prism'));
const Orb = lazy(() => import('./components/Orb'));
const Topography = lazy(() => import('./components/Topography'));
const Ballpit = lazy(() => import('./components/Ballpit'));
const Antigravity = lazy(() => import('./components/Antigravity'));
const HomeHead = lazy(() => import('./components/HomeHead'));
const serviceBallColors = ['#1d7cff', '#ffffff'];
const aboutParticleColors = ['#5227FF', '#FF9FFC', '#B497CF'];

interface GridProps {
  linesColor: string; scanColor: string; cells: number; depth: number;
  depthFade: number; lineThickness: number; lineStyle: 'solid' | 'dashed' | 'dotted'; scanDuration: number; scanDelay: number;
  scanDirection: string; scanWidth: number; trail: number; glow: number;
  shading: number; reflection: number; parallax: number; dpr: number;
  lightMode: boolean; scanEnabled: boolean; autoScan: boolean; interactive: boolean;
  intro: boolean; paused: boolean; enableWebcam: boolean; enableGyro: boolean;
  clickEffect: string; points: boolean;
  surfaceVideo?: { webm: string; mp4: string; poster: string; aspect?: number } | null;
}
const GridScan = GridScanSource as unknown as ComponentType<GridProps>;
const motionQuery = '(prefers-reduced-motion: reduce)';
const mobileQuery = '(max-width: 680px)';
// Homepage-only film embedded in the far wall of the GridScan room.
const neuralEchoSurface = {
  webm: '/assets/neural-echo/neural-echo.webm',
  mp4: '/assets/neural-echo/neural-echo.mp4',
  poster: '/assets/neural-echo/neural-echo-poster.jpg',
  aspect: 16 / 9
};

function mediaSubscription(query: string, callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const subscribeMotion = (callback: () => void) => mediaSubscription(motionQuery, callback);
const subscribeMobile = (callback: () => void) => mediaSubscription(mobileQuery, callback);
function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function Accent({ profile, light, still, mobile }: { profile: BackgroundProfile; light: boolean; still: boolean; mobile: boolean }) {
  const colors = light ? [profile.light, profile.secondaryLight] : [profile.dark, profile.secondary];
  const dpr = mobile ? 1 : 0.8;
  const variant = profile.variant;

  switch (profile.effect) {
    case 'antigravity': return <Antigravity colors={aboutParticleColors} count={mobile ? 1000 : 1500}
      magnetRadius={9} ringRadius={7} particleSize={0.9} waveAmplitude={1.8} ambient={0.61}
      autoAnimate={!still} interactive={!still} clickBurst={!still} intro={false}
      lightMode={light} paused={still} maxDevicePixelRatio={mobile ? 1 : 0.8} />;
    case 'waves': return <GradientWaves horizonColor={colors[0]} waveColor={colors[1]} crestColor={light ? profile.light : '#ece9ff'} lightMode={light} backgroundColor="transparent" paused={still} intro={false} mouseInteraction={!still} swellOnClick={!still} quality="low" dpr={dpr} speed={0.2 + (variant % 4) * 0.035} tilt={58 + variant % 10} amplitude={2.1} grain={0.03} brightness={light ? 1.5 : 1} opacity={light ? 1 : 0.85} />;
    case 'galaxy': return <Galaxy starColors={colors} lightMode={light} transparent disableAnimation={still} intro={false} mouseInteraction={!still} clickWarp={!still} dpr={dpr} density={0.65 + variant % 4 * 0.13} layers={3} starSpeed={0.18} speed={0.5} rotationSpeed={0.035 + variant % 3 * 0.01} starSize={light ? 1.5 : 1.1} flareIntensity={light ? 0.45 : 0.3} glowIntensity={light ? 0.5 : 0.28} />;
    case 'prism': return <Prism colors={colors} lightMode={light} animationType={still ? 'static' : '3drotate'} timeScale={still ? 0 : 0.22 + variant % 4 * 0.035} intro={false} interactive={!still} dpr={dpr} resolution={0.8} glow={light ? 1.3 : 0.8} noise={0.015} height={3 + variant % 3 * 0.4} baseWidth={4.3} scale={2.0} />;
    case 'orb': return <Orb colors={colors} lightMode={light} backgroundColor="transparent" size={0.95} speed={0.28 + variant % 3 * 0.03} paused={still} intro={false} followCursor={!still} clickPulse={!still} dpr={dpr} glow={light ? 0.45 : 0.3} bleed={0.22} wobble={0.45} tiltX={variant % 4 * 0.14} tiltY={0.3} opacity={light ? 1 : 0.78} />;
    case 'topography': return <Topography color={colors[1]} lineCount={22} lineWidth={light ? 1.5 : 1.2} elevation={1} foreground={0.2} tilt={32} speed={0.25} direction="forward" glow={mobile ? 0.3 : 0.6} depthOfField={mobile ? 0.25 : 0.4} fog={0.35} brightness={1.35} hoverEffect="lift" clickEffect="pulse" mouseInteraction={!still} intro={false} lightMode={light} paused={still} dpr={mobile ? 0.85 : 0.8} />;
    case 'ballpit': return <Ballpit count={mobile ? 52 : 100} colors={serviceBallColors} material="frosted"
      gravity={0} drift={0.2} minSize={0.5} maxSize={0.95} depth={6} wallBounce={0.75}
      lightIntensity={3} exposure={0.75} shadows={0.55} intro={false}
      followCursor={false} grab={false} clickEffect="none" interactive={false} paused={still} dpr={mobile ? 1 : 0.85} />;
    default: return null;
  }
}

function SiteBackground({ profile }: { profile: BackgroundProfile }) {
  const light = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === 'light', () => false);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches, () => false);
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem('hka-background-paused') === 'true'; } catch { return false; }
  });
  const [headTarget, setHeadTarget] = useState<HTMLElement | null>(null);
  const isHome = route === 'index';
  const hasAnimatedBackground = isHome || profile.effect !== 'grid';
  const still = paused || reduced;
  const accent = light ? profile.light : profile.dark;
  const secondary = light ? profile.secondaryLight : profile.secondary;

  useEffect(() => {
    setHeadTarget(document.querySelector<HTMLElement>('[data-home-head]'));
    document.documentElement.style.setProperty('--scene-accent', accent);
    document.documentElement.style.setProperty('--scene-secondary', secondary);
    document.documentElement.style.setProperty('--case-accent', accent);
    document.body.dataset.backgroundState = still ? 'paused' : 'animated';
    document.body.dataset.backgroundEffect = profile.effect;
    try { localStorage.setItem('hka-background-paused', String(paused)); } catch { /* Private browsing remains usable. */ }
  }, [accent, secondary, still, paused, profile.effect]);

  const Icon = still ? Play : Pause;
  const ThemeIcon = light ? Moon : Sun;
  const controls = <>
    <button className="theme-toggle" data-card-theme type="button" aria-label={`Switch to ${light ? 'dark' : 'light'} theme`} aria-pressed={!light}
      onClick={() => document.dispatchEvent(new CustomEvent('portfolio-theme-request', { detail: { theme: light ? 'dark' : 'light' } }))}>
      <ThemeIcon size={17} aria-hidden="true" />
    </button>
    {hasAnimatedBackground && <button className="motion-toggle" type="button" aria-label={still ? 'Resume background animation' : 'Pause background animation'} aria-pressed={paused} title={reduced ? 'Reduced motion is enabled on this device' : still ? 'Resume background animation' : 'Pause background animation'} disabled={reduced} onClick={() => setPaused(value => !value)}><Icon size={17} aria-hidden="true" /></button>}
  </>;
  return <>
    <div className="site-background" aria-hidden="true" data-effect={profile.effect} style={{ '--scene-accent': accent, '--scene-secondary': secondary } as CSSProperties}>
      <div className="site-background-base" />
      {isHome && <div className="site-background-grid site-background-layer">
        {/* The homepage uses the supplied dotted grid; no opening or repeating scan. */}
        <GridScan key={String(reduced)} linesColor="#105ab9" scanColor="#7dd3fc"
          cells={15} depth={3} depthFade={0.49} lineThickness={1.7} lineStyle="dotted"
          scanDuration={2.4} scanDelay={1.6} scanDirection="forward"
          scanWidth={1.1} trail={1} glow={1.18}
          shading={0.7} reflection={1} parallax={still ? 0 : 2}
          dpr={1} lightMode={light} scanEnabled={false} autoScan={false}
          interactive={!still} paused={still} intro={false} points
          clickEffect={still ? 'none' : 'ping'} enableWebcam={false} enableGyro={false}
          surfaceVideo={neuralEchoSurface} />
      </div>}
      {profile.effect !== 'grid' && <div className="site-background-accent site-background-layer"><Suspense fallback={null}><Accent profile={profile} light={light} still={still} mobile={mobile} /></Suspense></div>}
      <div className="site-background-readability" />
    </div>
    {headerNavTarget && createPortal(<SiteCardNav area="header" light={light} controls={controls} />, headerNavTarget)}
    {footerNavTarget && createPortal(<><SiteCardNav area="footer" light={light} /><ContactLinks footer /><div className="card-nav-footer-meta"><span>{footerCredit}</span><span>© {new Date().getFullYear()}</span></div></>, footerNavTarget)}
    {isHome && headTarget && createPortal(<Suspense fallback={null}><HomeHead light={light} still={still} mobile={mobile} /></Suspense>, headTarget)}
  </>;
}

const route = document.body.dataset.background || 'index';
// Apply the final theme after shared multi-page CSS, regardless of chunk order.
const themeLink = document.createElement('link');
themeLink.rel = 'stylesheet';
themeLink.href = themeStylesheet;
themeLink.dataset.hkaTheme = 'true';
document.head.append(themeLink);
const profile = backgroundProfiles[route] || backgroundProfiles.index;
function createNavigationTarget(selector: string, area: string) {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) return null;
  const host = document.createElement('div');
  host.className = `site-card-nav-host site-card-nav-host--${area}`;
  element.dataset.cardNavigation = area;
  element.replaceChildren(host);
  return host;
}
const footerCredit = document.querySelector('.site-footer > span')?.textContent || 'HARRISON APPIAH / MADE WITH CURIOSITY';
const headerNavTarget = createNavigationTarget('.site-header', 'header');
const footerNavTarget = createNavigationTarget('.site-footer', 'footer');
const root = document.createElement('div');
root.id = 'site-background-root';
document.body.prepend(root);
createRoot(root).render(<SiteBackground profile={profile} />);

export type BackgroundEffect = 'grid' | 'waves' | 'galaxy' | 'prism' | 'orb' | 'topography' | 'ballpit' | 'antigravity';

export interface BackgroundProfile {
  effect: BackgroundEffect;
  dark: string;
  light: string;
  secondary: string;
  secondaryLight: string;
  cells: number;
  depth: number;
  duration: number;
  direction: 'forward' | 'backward' | 'pingpong';
  variant: number;
}

// Each route has its own palette and background effect.
export const backgroundProfiles: Record<string, BackgroundProfile> = {
  index: { effect: 'grid', dark: '#b696ff', light: '#5424b8', secondary: '#58dcff', secondaryLight: '#006b99', cells: 8, depth: 3.8, duration: 4.4, direction: 'pingpong', variant: 0 },
  about: { effect: 'antigravity', dark: '#a18cff', light: '#5429ad', secondary: '#5fcde7', secondaryLight: '#007f9c', cells: 7, depth: 3.3, duration: 5.1, direction: 'forward', variant: 1 },
  projects: { effect: 'galaxy', dark: '#69c9ff', light: '#1859ba', secondary: '#c7a3ff', secondaryLight: '#7128b4', cells: 9, depth: 4.2, duration: 4.8, direction: 'backward', variant: 2 },
  lab: { effect: 'prism', dark: '#dc99ff', light: '#84239f', secondary: '#75e4ef', secondaryLight: '#007787', cells: 6, depth: 2.8, duration: 4.1, direction: 'pingpong', variant: 3 },
  experiments: { effect: 'prism', dark: '#8aabff', light: '#234db5', secondary: '#ea92da', secondaryLight: '#a3207d', cells: 10, depth: 4.8, duration: 3.8, direction: 'backward', variant: 4 },
  journey: { effect: 'waves', dark: '#efb69f', light: '#a23645', secondary: '#bc98ff', secondaryLight: '#7225b2', cells: 7, depth: 4.1, duration: 5.6, direction: 'forward', variant: 5 },
  services: { effect: 'ballpit', dark: '#83bdff', light: '#1659ba', secondary: '#ffffff', secondaryLight: '#4e86c7', cells: 8, depth: 3.2, duration: 4.9, direction: 'pingpong', variant: 6 },
  technologies: { effect: 'topography', dark: '#74e1c1', light: '#006c56', secondary: '#4f7cff', secondaryLight: '#1849b6', cells: 11, depth: 4.7, duration: 4.0, direction: 'backward', variant: 7 },
  contact: { effect: 'orb', dark: '#c3a0ff', light: '#6826b1', secondary: '#a5dfc8', secondaryLight: '#137552', cells: 6, depth: 2.7, duration: 5.3, direction: 'pingpong', variant: 8 },
  ganadevice: { effect: 'prism', dark: '#83b7ff', light: '#2454b2', secondary: '#9de6cc', secondaryLight: '#157155', cells: 9, depth: 4.0, duration: 4.7, direction: 'forward', variant: 9 },
  anansego: { effect: 'galaxy', dark: '#62d7ff', light: '#006a98', secondary: '#ffa7c2', secondaryLight: '#ac2e66', cells: 8, depth: 5.1, duration: 3.9, direction: 'backward', variant: 10 },
  techserect: { effect: 'galaxy', dark: '#bb9cff', light: '#6224b2', secondary: '#70c6ff', secondaryLight: '#0a66ae', cells: 10, depth: 5.6, duration: 4.6, direction: 'pingpong', variant: 11 },
  echoes: { effect: 'waves', dark: '#99dfca', light: '#087562', secondary: '#b5bdff', secondaryLight: '#454abb', cells: 5, depth: 3.5, duration: 6.1, direction: 'forward', variant: 12 },
  'signal-study': { effect: 'grid', dark: '#8dc6ff', light: '#245ea9', secondary: '#93e5db', secondaryLight: '#00726f', cells: 12, depth: 4.3, duration: 4.2, direction: 'pingpong', variant: 13 },
  'orbital-study': { effect: 'orb', dark: '#9eacff', light: '#464bb3', secondary: '#84d4ff', secondaryLight: '#076f9f', cells: 7, depth: 5.3, duration: 5.2, direction: 'backward', variant: 14 },
  'form-study': { effect: 'prism', dark: '#f3a3ce', light: '#a0286d', secondary: '#b6a9ff', secondaryLight: '#5c39b7', cells: 6, depth: 3.1, duration: 5.0, direction: 'forward', variant: 15 }
};

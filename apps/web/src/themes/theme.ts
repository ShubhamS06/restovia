export type ThemeMode = 'light' | 'dark' | 'system';
export type Palette = {
  background: string;
  surface: string;
  foreground: string;
  muted: string;
  border: string;
  sidebarBackground: string;
  sidebarForeground: string;
};
export type ThemeConfiguration = {
  mode: ThemeMode;
  primary: string;
  secondary: string;
  accent: string;
  destructive: string;
  light: Palette;
  dark: Palette;
  radius: number;
  typography: 'modern' | 'classic' | 'rounded';
  density: 'comfortable' | 'compact';
  buttonStyle: 'solid' | 'soft' | 'outline';
  sidebarStyle: 'solid' | 'tinted' | 'contrast';
};

export const defaultTheme: ThemeConfiguration = {
  mode: 'light', primary: '#bc563a', secondary: '#425d50', accent: '#e9a15f', destructive: '#c73f43',
  light: { background: '#f7f7f5', surface: '#ffffff', foreground: '#242522', muted: '#888a84', border: '#ededea', sidebarBackground: '#ffffff', sidebarForeground: '#242522' },
  dark: { background: '#171916', surface: '#20231f', foreground: '#ecece8', muted: '#a0a39a', border: '#31342f', sidebarBackground: '#1c1e1b', sidebarForeground: '#ecece8' },
  radius: 14, typography: 'modern', density: 'comfortable', buttonStyle: 'solid', sidebarStyle: 'solid',
};

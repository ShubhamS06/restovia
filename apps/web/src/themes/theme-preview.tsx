import type { CSSProperties } from 'react';
import { useTheme } from './use-theme';

export function ThemeTokensPreview() {
  const { theme } = useTheme();
  const paletteKey = theme.mode === 'dark' || (theme.mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  const palette = theme[paletteKey];
  const style = { '--preview-primary': theme.primary, '--preview-surface': palette.surface, '--preview-background': palette.background, '--preview-foreground': palette.foreground } as CSSProperties;
  return <div className="theme-preview" style={style} aria-label="Live theme preview"><div className="theme-preview-card"><span className="theme-preview-mark">R</span><span><b>Urban Table</b><small>Preview card</small></span><button type="button">Open</button></div><div className="theme-preview-bars"><i/><i/><i/></div></div>;
}

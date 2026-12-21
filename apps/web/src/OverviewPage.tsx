import { ChevronDown, Moon, Palette, Settings2, Sun } from 'lucide-react';
import { ThemeTokensPreview } from './themes/theme-preview';
import { useTheme } from './themes/use-theme';
import type { Palette as ThemePalette } from './themes/theme';
import { LiveDashboard } from './dashboard-live';
import './index.css';

function ThemeSettings() {
  const { theme, updateTheme, updatePalette, resetTheme } = useTheme();
  const paletteKey = theme.mode === 'dark' || (theme.mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  const palette = theme[paletteKey];
  const paletteFields: { key: keyof ThemePalette; label: string }[] = [
    { key: 'background', label: 'Background' }, { key: 'surface', label: 'Surface' }, { key: 'foreground', label: 'Text' },
    { key: 'muted', label: 'Muted text' }, { key: 'border', label: 'Borders' }, { key: 'sidebarBackground', label: 'Sidebar' },
    { key: 'sidebarForeground', label: 'Sidebar text' },
  ];
  return <>
    <section className="theme-card">
      <div className="theme-copy"><span className="theme-icon"><Palette size={19}/></span><div><b>Your workspace, your style</b><p>Preview your brand tokens and adjust appearance across the app.</p></div></div>
      <div className="theme-controls"><div className="mode-control" aria-label="Theme mode"><button className={theme.mode==='light'?'on':''} aria-label="Light theme" onClick={()=>updateTheme('mode','light')}><Sun size={15}/></button><button className={theme.mode==='dark'?'on':''} aria-label="Dark theme" onClick={()=>updateTheme('mode','dark')}><Moon size={15}/></button><button className={theme.mode==='system'?'on':''} aria-label="System theme" onClick={()=>updateTheme('mode','system')}><Settings2 size={15}/></button></div>{['#bc563a','#425d50','#4b65aa','#8558a6'].map(color=><button key={color} className={`swatch ${theme.primary===color?'chosen':''}`} aria-label={`Set brand color ${color}`} style={{'--swatch':color} as React.CSSProperties} onClick={()=>updateTheme('primary',color)}/>)}</div>
    </section>
    <details className="theme-settings">
      <summary><span>Theme settings</span><small>Brand, palette, typography, density and component style</small><ChevronDown size={15}/></summary>
      <div className="theme-settings-body">
        <div className="theme-field-group"><div className="settings-section-title">Brand colours</div><div className="theme-color-grid">
          {[{key:'primary' as const,label:'Primary'},{key:'secondary' as const,label:'Secondary'},{key:'accent' as const,label:'Accent'},{key:'destructive' as const,label:'Destructive'}].map(({key,label})=><label className="color-field" key={key}><span>{label}</span><input type="color" value={theme[key]} onChange={(event)=>updateTheme(key,event.target.value)}/><code>{theme[key]}</code></label>)}
        </div></div>
        <div className="theme-field-group"><div className="settings-section-title">{paletteKey === 'dark' ? 'Dark' : 'Light'} palette</div><div className="theme-color-grid">
          {paletteFields.map(({key,label})=><label className="color-field" key={key}><span>{label}</span><input type="color" value={palette[key]} onChange={(event)=>updatePalette(key,event.target.value)}/><code>{palette[key]}</code></label>)}
        </div></div>
        <div className="theme-options-grid">
          <label className="select-field">Typography<select value={theme.typography} onChange={(event)=>updateTheme('typography',event.target.value as typeof theme.typography)}><option value="modern">Modern</option><option value="classic">Classic</option><option value="rounded">Rounded</option></select></label>
          <label className="select-field">Density<select value={theme.density} onChange={(event)=>updateTheme('density',event.target.value as typeof theme.density)}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
          <label className="select-field">Sidebar appearance<select value={theme.sidebarStyle} onChange={(event)=>updateTheme('sidebarStyle',event.target.value as typeof theme.sidebarStyle)}><option value="solid">Solid</option><option value="tinted">Tinted</option><option value="contrast">High contrast</option></select></label>
          <label className="select-field">Button style<select value={theme.buttonStyle} onChange={(event)=>updateTheme('buttonStyle',event.target.value as typeof theme.buttonStyle)}><option value="solid">Solid</option><option value="soft">Soft</option><option value="outline">Outline</option></select></label>
          <label className="range-field">Corner radius <span>{theme.radius}px</span><input type="range" min="4" max="24" value={theme.radius} onChange={(event)=>updateTheme('radius',Number(event.target.value))}/></label>
        </div>
        <ThemeTokensPreview />
        <div className="theme-settings-footer"><small>Live preview · Changes are held in this session until tenant settings are connected.</small><button onClick={resetTheme}>Reset to default</button></div>
      </div>
    </details>
  </>;
}

export default function OverviewPage() {
  return <LiveDashboard themeSettings={<ThemeSettings/>}/>;
}

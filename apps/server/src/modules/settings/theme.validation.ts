import { z } from 'zod';
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const palette = z.object({ background: color, surface: color, foreground: color, muted: color, border: color, sidebarBackground: color, sidebarForeground: color }).strict();
export const themeInput = z.object({ mode: z.enum(['light','dark','system']), primary: color, secondary: color, accent: color, destructive: color, light: palette, dark: palette, radius: z.number().int().min(4).max(24), typography: z.enum(['modern','classic','rounded']), density: z.enum(['comfortable','compact']), buttonStyle: z.enum(['solid','soft','outline']), sidebarStyle: z.enum(['solid','tinted','contrast']) }).strict();

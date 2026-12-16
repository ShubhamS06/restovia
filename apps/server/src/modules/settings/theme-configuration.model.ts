import { Schema, model, type InferSchemaType } from 'mongoose';

const hexColor = /^#[0-9a-fA-F]{6}$/;
const paletteSchema = new Schema({
  background: { type: String, required: true, match: hexColor },
  surface: { type: String, required: true, match: hexColor },
  foreground: { type: String, required: true, match: hexColor },
  muted: { type: String, required: true, match: hexColor },
  border: { type: String, required: true, match: hexColor },
  sidebarBackground: { type: String, required: true, match: hexColor },
  sidebarForeground: { type: String, required: true, match: hexColor },
}, { _id: false });

const themeConfigurationSchema = new Schema({
  tenantId: { type: Schema.Types.ObjectId, required: true },
  mode: { type: String, enum: ['light', 'dark', 'system'], default: 'system', required: true },
  primary: { type: String, match: hexColor, required: true },
  secondary: { type: String, match: hexColor, required: true },
  accent: { type: String, match: hexColor, required: true },
  destructive: { type: String, match: hexColor, required: true },
  light: { type: paletteSchema, required: true },
  dark: { type: paletteSchema, required: true },
  radius: { type: Number, min: 4, max: 24, default: 14, required: true },
  typography: { type: String, enum: ['modern', 'classic', 'rounded'], default: 'modern', required: true },
  density: { type: String, enum: ['comfortable', 'compact'], default: 'comfortable', required: true },
  buttonStyle: { type: String, enum: ['solid', 'soft', 'outline'], default: 'solid', required: true },
  sidebarStyle: { type: String, enum: ['solid', 'tinted', 'contrast'], default: 'solid', required: true },
}, { timestamps: true, collection: 'theme_configurations', strict: 'throw' });

themeConfigurationSchema.index({ tenantId: 1 }, { unique: true });

export type ThemeConfigurationDocument = InferSchemaType<typeof themeConfigurationSchema>;
export const ThemeConfigurationModel = model('ThemeConfiguration', themeConfigurationSchema);

import { AppError } from '../../common/errors.js';
import type { AuthContext } from '../auth/auth.types.js';
import { ThemeConfigurationModel } from './theme-configuration.model.js';
import { themeInput } from './theme.validation.js';

export async function getTheme(tenantId: string) { return ThemeConfigurationModel.findOne({ tenantId }).lean(); }
export async function saveTheme(auth: AuthContext, input: unknown) {
  const parsed = themeInput.safeParse(input);
  if (!parsed.success) throw new AppError(400, 'INVALID_THEME', 'Theme configuration is invalid.');
  return ThemeConfigurationModel.findOneAndUpdate({ tenantId: auth.tenantId }, { $set: parsed.data, $setOnInsert: { tenantId: auth.tenantId } }, { upsert: true, new: true, runValidators: true }).lean();
}

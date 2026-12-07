// Registers every non-English catalog. Import this once (from main.js or a test) before t().
import { registerCatalog } from '../core/i18n.js';
import ZH_CN from './zh-CN/index.js';
import EN from './en.js';

registerCatalog('zh-CN', ZH_CN);
registerCatalog('en', EN);

import { createI18n } from '@uzcard/ui';
import { resources } from './resources';

export default createI18n({ resources, defaultNS: 'common', storageKey: 'uzcard-admin.lang' });

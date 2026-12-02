import 'i18next';
import type { uiResources } from '@uzcard/ui';
import type { resources } from './resources';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: (typeof resources)['ru'] & (typeof uiResources)['ru'];
  }
}

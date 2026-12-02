import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Role } from './api';

/** System roles are translated; custom roles show the name the owner typed. */
export function useRoleName() {
  const { t } = useTranslation('common');
  return useCallback(
    (role: Pick<Role, 'name' | 'system'> | undefined) => {
      if (!role) return '';
      return role.system ? t(`role.${role.system}`) : role.name;
    },
    [t],
  );
}

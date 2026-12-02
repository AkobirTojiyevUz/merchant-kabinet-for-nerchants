import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChannelBinding, TerminalReason } from './types';

/** "Агент · Тошматов Азиз" / "Самостоятельно" */
export function useBindingLabel() {
  const { t } = useTranslation();
  return useCallback(
    (binding: ChannelBinding) =>
      [t(`channel.${binding.channel}`), binding.owner?.name].filter(Boolean).join(' · '),
    [t],
  );
}

export function useTerminalReason() {
  const { t } = useTranslation();
  return useCallback(
    (reason: TerminalReason | undefined, params?: Record<string, string>) =>
      reason ? t(`terminalReason.${reason}`, { mcc: '', ...params }) : '',
    [t],
  );
}

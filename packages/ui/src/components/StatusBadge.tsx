import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Tone } from '../tokens/semantic';

interface PillProps {
  tone: Tone;
  /** Hide the leading dot (for counters and tags rather than statuses). */
  plain?: boolean;
  children: ReactNode;
}

/** Coloured pill; colours come from `--tone-*` CSS variables. */
export function Pill({ tone, plain, children }: PillProps) {
  return <span className={`status status--${tone}${plain ? ' status--plain' : ''}`}>{children}</span>;
}

type ToneMap = Record<string, Record<string, Tone>>;

/**
 * Builds an app-specific `<StatusBadge group value />`. The app declares once
 * which tone each backend status gets; the label is read from
 * `{namespace}:status.{group}.{value}`.
 */
export function createStatusBadge<const M extends ToneMap>(tones: M, namespace: string) {
  function StatusBadge<G extends keyof M & string>({
    group,
    value,
  }: {
    group: G;
    value: keyof M[G] & string;
  }) {
    const { t } = useTranslation();
    return <Pill tone={tones[group][value]}>{t(`${namespace}:status.${group}.${value}` as never)}</Pill>;
  }
  return StatusBadge;
}

export type StatusValue<M extends ToneMap, G extends keyof M> = keyof M[G] & string;

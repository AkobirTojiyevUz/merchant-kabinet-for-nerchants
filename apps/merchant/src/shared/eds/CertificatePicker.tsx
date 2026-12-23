import { formatDate, formatInn, Pill } from '@uzcard/ui';
import { Radio } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import styles from './CertificatePicker.module.css';
import { taxIdOfKey, type Certificate } from './types';

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.line}>
      <dt>{label}:</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Everything that tells one key from another, one fact per line, in the order E-IMZO users know. */
function CertificateDetails({ cert, mark }: { cert: Certificate; mark?: ReactNode }) {
  const { t } = useTranslation('common');
  const taxId = taxIdOfKey(cert);

  return (
    <dl className={styles.details}>
      {cert.serial && <Line label={t('eds.field.serial')}>{cert.serial}</Line>}
      {taxId && (
        <Line label={t(cert.inn ? 'eds.field.inn' : 'eds.field.pinfl')}>
          {formatInn(taxId)}
          <Pill tone={cert.kind === 'director' ? 'info' : 'success'}>{t(`eds.kind.${cert.kind}`)}</Pill>
          {mark}
        </Line>
      )}
      {cert.orgName && <Line label={t('eds.field.org')}>{cert.orgName}</Line>}
      <Line label={t('eds.field.holder')}>{cert.holder}</Line>
      <Line label={t('eds.field.validity')}>
        {[cert.validFrom, cert.validTo]
          .filter(Boolean)
          .map((date) => formatDate(date))
          .join(' – ')}
        <StatusBadge group="certificate" value={cert.expired ? 'expired' : 'valid'} />
      </Line>
    </dl>
  );
}

interface Props {
  certificates: Certificate[];
  value: string | undefined;
  onChange: (id: string) => void;
  /** Accessible name of the list. */
  label: string;
  /** Extra mark next to the tax number, e.g. «prepared by the manager». */
  mark?: (cert: Certificate) => ReactNode;
}

/** The one way E-IMZO keys are shown and chosen in the cabinet. */
export function CertificatePicker({ certificates, value, onChange, label, mark }: Props) {
  return (
    <Radio.Group
      value={value}
      onChange={(e) => onChange(e.target.value as string)}
      className={styles.list}
      aria-label={label}
    >
      {certificates.map((cert) => (
        <label
          key={cert.id}
          className={[styles.option, value === cert.id && styles.selected, cert.expired && styles.expired]
            .filter(Boolean)
            .join(' ')}
        >
          <Radio value={cert.id} disabled={cert.expired} />
          <CertificateDetails cert={cert} mark={mark?.(cert)} />
        </label>
      ))}
    </Radio.Group>
  );
}

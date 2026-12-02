import { CheckOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { checkPassword, PASSWORD_RULES } from '../lib/password';
import styles from './Checklist.module.css';

export interface ChecklistItem {
  key: string;
  label: ReactNode;
  done: boolean;
}

/** Live requirement list: ✓ green when met, grey dot otherwise. */
export function Checklist({ items }: { items: ChecklistItem[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.key} className={item.done ? styles.done : styles.todo}>
          {item.done ? <CheckOutlined /> : <span className={styles.dot} />}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

interface PasswordChecklistProps {
  password: string;
  confirm: string;
  /** Extra leading requirements, e.g. "login is valid". */
  extra?: ChecklistItem[];
}

export function PasswordChecklist({ password, confirm, extra = [] }: PasswordChecklistProps) {
  const { t } = useTranslation('ui');
  const { results } = checkPassword(password, confirm);
  return (
    <Checklist
      items={[
        ...extra,
        ...PASSWORD_RULES.map((rule) => ({ key: rule, label: t(`password.${rule}`), done: results[rule] })),
      ]}
    />
  );
}

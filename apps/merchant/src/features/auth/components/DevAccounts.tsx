import { ExperimentOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

export interface DevAccount {
  name: string;
  login: string;
  password: string;
}

/**
 * Backend test accounts for `npm run dev`, read from the gitignored `.env.development.local`
 * (`VITE_DEV_ACCOUNTS`). Production builds drop this entirely: `import.meta.env.DEV` is false there.
 */
function readAccounts(): DevAccount[] {
  if (!import.meta.env.DEV || !import.meta.env.VITE_DEV_ACCOUNTS) return [];
  try {
    const parsed: unknown = JSON.parse(import.meta.env.VITE_DEV_ACCOUNTS);
    return Array.isArray(parsed) ? (parsed as DevAccount[]) : [];
  } catch {
    return [];
  }
}

const ACCOUNTS = readAccounts();

/** One button per test account: fills the form and signs in. */
export function DevAccounts({
  onPick,
  disabled,
}: {
  onPick: (account: DevAccount) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation('auth');
  if (!ACCOUNTS.length) return null;

  return (
    <Flex vertical gap={8} style={{ marginTop: 16 }}>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        <ExperimentOutlined /> {t('login.devAccounts')}
      </Typography.Text>
      <Flex gap={8} wrap>
        {ACCOUNTS.map((account) => (
          <Button key={account.login} size="small" disabled={disabled} onClick={() => onPick(account)}>
            {account.name}
          </Button>
        ))}
      </Flex>
    </Flex>
  );
}

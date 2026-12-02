import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, QueryState } from '@uzcard/ui';
import { Button, Result } from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { registrationKeys, registrationQueries } from '../api';
import { RegistrationSteps } from '../components/RegistrationSteps';
import { usePause } from '../lib/usePause';
import { DataStep } from '../steps/data/DataStep';
import { DeclinedStep, ExistsStep, ResumeStep, SuccessStep, WaitStep } from '../steps/StatusSteps';
import type { RegistrationSession } from '../types';
import styles from '../registration.module.css';

type View = 'wait' | 'resume' | 'exists' | 'data' | 'success' | 'declined';

function viewOf(session: RegistrationSession, paused: boolean): View {
  if (session.status === 'registered') return 'success';
  if (session.status === 'declined') return 'declined';
  if (paused) return 'resume';
  if (session.status === 'fetching') return 'wait';
  return session.kind === 'exists' ? 'exists' : 'data';
}

const STEP_INDEX: Record<View, 0 | 1 | 2> = {
  wait: 0,
  resume: 0,
  exists: 0,
  data: 1,
  declined: 1,
  success: 2,
};

function NotFound() {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  return (
    <Result
      status="404"
      title={t('errors.sessionNotFound')}
      extra={
        <Button type="primary" onClick={() => void navigate('/register')}>
          {t('anotherKey')}
        </Button>
      }
    />
  );
}

/** Renders whichever registration step the server says the session is on. */
export function SessionPage() {
  const { sessionId = '' } = useParams();
  const queryClient = useQueryClient();
  const query = useQuery(registrationQueries.session(sessionId));
  const { paused } = usePause();
  const [token, setToken] = useState<string | null>(null);

  if (query.error instanceof ApiError && query.error.status === 404) return <NotFound />;

  return (
    <QueryState query={query}>
      {(session) => {
        const view = viewOf(session, paused);
        const registered = (value: string) => {
          setToken(value);
          void queryClient.invalidateQueries({ queryKey: registrationKeys.session(sessionId) });
        };
        const steps = {
          wait: <WaitStep session={session} />,
          resume: <ResumeStep session={session} />,
          exists: <ExistsStep session={session} />,
          data: <DataStep session={session} onRegistered={registered} />,
          success: <SuccessStep session={session} token={token} />,
          declined: <DeclinedStep />,
        } satisfies Record<View, ReactNode>;

        return (
          <div className={styles.stack}>
            <RegistrationSteps current={STEP_INDEX[view]} />
            {steps[view]}
          </div>
        );
      }}
    </QueryState>
  );
}

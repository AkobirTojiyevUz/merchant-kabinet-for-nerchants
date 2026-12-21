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
import { FinishStep } from '../steps/data/FinishStep';
import { ClosedStep, DeclinedStep, ResumeStep, ReviewStep, SuccessStep } from '../steps/StatusSteps';
import type { Registered } from '../lib/useRegister';
import type { RegistrationSession } from '../types';
import styles from '../registration.module.css';

type View = 'resume' | 'data' | 'finish' | 'review' | 'closed' | 'success' | 'declined';

/** `review` polls every 30 s: when the operator approves, the same page turns into `finish`. */
function viewOf(session: RegistrationSession, paused: boolean): View {
  switch (session.status) {
    case 'registered':
      return 'success';
    case 'signed':
    case 'approved':
      return 'finish';
    case 'declined':
      return 'declined';
    case 'review':
      return 'review';
    case 'rejected':
    case 'expired':
      return 'closed';
    default:
      return paused ? 'resume' : 'data';
  }
}

const STEP_INDEX: Record<View, 0 | 1 | 2> = {
  resume: 0,
  data: 1,
  finish: 1,
  review: 1,
  closed: 1,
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

  if (query.error instanceof ApiError && query.error.is('ONBOARDING_SESSION_NOT_FOUND')) return <NotFound />;

  return (
    <QueryState query={query}>
      {(session) => {
        const view = viewOf(session, paused);
        const registered = ({ token: value }: Registered) => {
          setToken(value);
          void queryClient.invalidateQueries({ queryKey: registrationKeys.session(sessionId) });
        };
        const steps = {
          resume: <ResumeStep session={session} />,
          review: <ReviewStep session={session} />,
          closed: <ClosedStep session={session} />,
          data: <DataStep session={session} onRegistered={registered} />,
          finish: <FinishStep session={session} onRegistered={registered} />,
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

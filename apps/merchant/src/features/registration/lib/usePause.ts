import { useSearchParams } from 'react-router';

/** «Выйти, продолжу позже» — kept in the URL so the resume screen survives a reload. */
export function usePause() {
  const [params, setParams] = useSearchParams();
  return {
    paused: params.has('paused'),
    pause: () => setParams({ paused: '1' }, { replace: true }),
    resume: () => setParams({}, { replace: true }),
  };
}

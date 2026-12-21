import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import type { AgentContext } from '../types';

const STORAGE_KEY = 'uzcard-merchant.agent-link';
const SAFE = /^[A-Za-z0-9_-]+$/;
const TOKEN_MAX = 256;
const CODE_MAX = 64;

/** The server's own format; anything else is refused before it is sent. */
export const isValidAgentContext = (agent: AgentContext) =>
  'token' in agent
    ? SAFE.test(agent.token) && agent.token.length <= TOKEN_MAX
    : SAFE.test(agent.code) && agent.code.length <= CODE_MAX;

function read(): AgentContext | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AgentContext) : null;
  } catch {
    return null;
  }
}

function write(agent: AgentContext | null) {
  try {
    if (agent) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(agent));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode: the link lasts while the page stays open */
  }
}

/**
 * The manager's link the registration came from: `register/agent/:token` or `register/code/:linkCode`.
 * It is kept in this tab's storage, so a reload or a return from the E-IMZO window still starts the
 * session with it; `clear` drops it once the session exists or the merchant goes on without it.
 */
export function useAgentContext() {
  const { token, linkCode } = useParams();
  const [stored, setStored] = useState(read);

  useEffect(() => {
    if (token) write({ token });
    else if (linkCode) write({ code: linkCode });
  }, [token, linkCode]);

  const agent: AgentContext | null = token ? { token } : linkCode ? { code: linkCode } : stored;
  const clear = useCallback(() => {
    write(null);
    setStored(null);
  }, []);
  return { agent, clear };
}

import { createHttp, createTokenStore } from '@uzcard/ui';
import { env } from '@/config/env';

export const tokens = createTokenStore('uzcard-admin.token');

export const http = createHttp(env.apiUrl, tokens);

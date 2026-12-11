import { approvalHandlers } from './approvals';
import { authHandlers } from './auth';
import { dictionaryHandlers } from './dictionaries';
import { funnelHandlers } from './funnel';
import { merchantHandlers } from './merchants';
import { moderationHandlers } from './moderation';
import { monitoringHandlers } from './monitoring';
import { partnerHandlers } from './partners';
import { registrationHandlers } from './registrations';
import { shellHandlers } from './shell';
import { staffHandlers } from './staff';
import { supportHandlers } from './support';

export const handlers = [
  ...authHandlers,
  ...shellHandlers,
  ...funnelHandlers,
  ...merchantHandlers,
  ...registrationHandlers,
  ...supportHandlers,
  ...monitoringHandlers,
  ...dictionaryHandlers,
  ...partnerHandlers,
  ...approvalHandlers,
  ...staffHandlers,
  ...moderationHandlers,
];

import { coreHandlers } from '../core/handlers';
import { authHandlers } from './auth';
import { registrationHandlers } from './registration';
import { homeHandlers } from './home';
import { notificationsHandlers } from './notifications';
import { operationsHandlers } from './operations';
import { terminalsHandlers } from './terminals';
import { productsHandlers } from './products';
import { branchesHandlers } from './branches';
import { staffHandlers } from './staff';
import { documentsHandlers } from './documents';
import { profileHandlers } from './profile';
import { accountHandlers } from './account';
import { guideHandlers } from './guide';
import { supportHandlers } from './support';
import { loyaltyHandlers } from './loyalty';

export const handlers = [
  ...coreHandlers,
  ...authHandlers,
  ...registrationHandlers,
  ...homeHandlers,
  ...notificationsHandlers,
  ...operationsHandlers,
  ...terminalsHandlers,
  ...productsHandlers,
  ...branchesHandlers,
  ...staffHandlers,
  ...documentsHandlers,
  ...profileHandlers,
  ...accountHandlers,
  ...guideHandlers,
  ...supportHandlers,
  ...loyaltyHandlers,
];

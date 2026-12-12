import { eimzoClient } from './eimzo';
import type { EdsClient } from './types';

export { EdsError, type Certificate, type EdsClient, type EdsErrorCode } from './types';

let active: EdsClient = eimzoClient;

/** The real E-IMZO by default; mock mode swaps in a simulator. */
export const registerEdsClient = (client: EdsClient) => {
  active = client;
};

export const eds: EdsClient = {
  isAvailable: () => active.isAvailable(),
  certificates: () => active.certificates(),
  sign: (id, data) => active.sign(id, data),
};

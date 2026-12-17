import { eimzoClient } from './eimzo';
import type { EdsClient } from './types';

export { EdsError, type Certificate, type EdsClient, type EdsErrorCode } from './types';

/** E-IMZO on this computer (CAPIWS). */
export const eds: EdsClient = eimzoClient;

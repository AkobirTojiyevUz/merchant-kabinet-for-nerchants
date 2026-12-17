import { createContext, useContext } from 'react';

export const PreviewContext = createContext(false);

/**
 * True under «Скоро»: the section is only a picture, so it must not call the backend
 * (its endpoints may not exist yet). Pass `enabled: !preview` to the section's queries.
 */
export const useComingSoonPreview = () => useContext(PreviewContext);

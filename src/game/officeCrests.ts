import type { OfficePracticeId } from './types';

/**
 * Wave 22 — wordless heraldic crests for the five playable offices and the
 * Chancery. Kept out of ASSET_PATHS on purpose: these are a separate crest
 * layer, not another set of archival plates, so the 100-plate catalogue stays
 * untouched.
 */
export const OFFICE_CRESTS: Record<OfficePracticeId, string> = {
  eugenicist: '/src/assets/images/crests/office_crest_eugenicist.jpg',
  chemist: '/src/assets/images/crests/office_crest_chemist.jpg',
  psychiatrist: '/src/assets/images/crests/office_crest_psychiatrist.jpg',
  executioner: '/src/assets/images/crests/office_crest_executioner.jpg',
  libitinarius: '/src/assets/images/crests/office_crest_libitinarius.jpg',
};

export const OFFICE_CHANCERY_CREST = '/src/assets/images/crests/office_crest_chancery_markus.jpg';

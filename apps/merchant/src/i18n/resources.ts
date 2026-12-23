import ruCommon from '@/locales/ru/common.json';
import ruAuth from '@/locales/ru/auth.json';
import ruRegistration from '@/locales/ru/registration.json';
import ruHome from '@/locales/ru/home.json';
import ruNotifications from '@/locales/ru/notifications.json';
import ruOperations from '@/locales/ru/operations.json';
import ruTerminals from '@/locales/ru/terminals.json';
import ruProducts from '@/locales/ru/products.json';
import ruBranches from '@/locales/ru/branches.json';
import ruStaff from '@/locales/ru/staff.json';
import ruDocuments from '@/locales/ru/documents.json';
import ruProfile from '@/locales/ru/profile.json';
import ruAccount from '@/locales/ru/account.json';
import ruGuide from '@/locales/ru/guide.json';
import ruSupport from '@/locales/ru/support.json';
import ruAnalytics from '@/locales/ru/analytics.json';
import ruMerchandising from '@/locales/ru/merchandising.json';
import ruErrors from '@/locales/ru/errors.json';
import uzCommon from '@/locales/uz/common.json';
import uzAuth from '@/locales/uz/auth.json';
import uzRegistration from '@/locales/uz/registration.json';
import uzHome from '@/locales/uz/home.json';
import uzNotifications from '@/locales/uz/notifications.json';
import uzOperations from '@/locales/uz/operations.json';
import uzTerminals from '@/locales/uz/terminals.json';
import uzProducts from '@/locales/uz/products.json';
import uzBranches from '@/locales/uz/branches.json';
import uzStaff from '@/locales/uz/staff.json';
import uzDocuments from '@/locales/uz/documents.json';
import uzProfile from '@/locales/uz/profile.json';
import uzAccount from '@/locales/uz/account.json';
import uzGuide from '@/locales/uz/guide.json';
import uzSupport from '@/locales/uz/support.json';
import uzAnalytics from '@/locales/uz/analytics.json';
import uzMerchandising from '@/locales/uz/merchandising.json';
import uzErrors from '@/locales/uz/errors.json';

export const resources = {
  ru: {
    common: ruCommon,
    auth: ruAuth,
    registration: ruRegistration,
    home: ruHome,
    notifications: ruNotifications,
    operations: ruOperations,
    terminals: ruTerminals,
    products: ruProducts,
    branches: ruBranches,
    staff: ruStaff,
    documents: ruDocuments,
    profile: ruProfile,
    account: ruAccount,
    guide: ruGuide,
    support: ruSupport,
    analytics: ruAnalytics,
    merchandising: ruMerchandising,
    /** Texts for backend error codes (the tag without `<service>.`), see `describeError`. */
    errors: ruErrors,
  },
  uz: {
    common: uzCommon,
    auth: uzAuth,
    registration: uzRegistration,
    home: uzHome,
    notifications: uzNotifications,
    operations: uzOperations,
    terminals: uzTerminals,
    products: uzProducts,
    branches: uzBranches,
    staff: uzStaff,
    documents: uzDocuments,
    profile: uzProfile,
    account: uzAccount,
    guide: uzGuide,
    support: uzSupport,
    analytics: uzAnalytics,
    merchandising: uzMerchandising,
    errors: uzErrors,
  },
} as const;

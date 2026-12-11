import ruApprovals from '@/locales/ru/approvals.json';
import ruAuth from '@/locales/ru/auth.json';
import ruCommon from '@/locales/ru/common.json';
import ruDictionaries from '@/locales/ru/dictionaries.json';
import ruFunnel from '@/locales/ru/funnel.json';
import ruMerchants from '@/locales/ru/merchants.json';
import ruModeration from '@/locales/ru/moderation.json';
import ruMonitoring from '@/locales/ru/monitoring.json';
import ruPartners from '@/locales/ru/partners.json';
import ruRegistrations from '@/locales/ru/registrations.json';
import ruStaff from '@/locales/ru/staff.json';
import ruSupport from '@/locales/ru/support.json';
import uzApprovals from '@/locales/uz/approvals.json';
import uzAuth from '@/locales/uz/auth.json';
import uzCommon from '@/locales/uz/common.json';
import uzDictionaries from '@/locales/uz/dictionaries.json';
import uzFunnel from '@/locales/uz/funnel.json';
import uzMerchants from '@/locales/uz/merchants.json';
import uzModeration from '@/locales/uz/moderation.json';
import uzMonitoring from '@/locales/uz/monitoring.json';
import uzPartners from '@/locales/uz/partners.json';
import uzRegistrations from '@/locales/uz/registrations.json';
import uzStaff from '@/locales/uz/staff.json';
import uzSupport from '@/locales/uz/support.json';

export const resources = {
  ru: {
    common: ruCommon,
    auth: ruAuth,
    funnel: ruFunnel,
    merchants: ruMerchants,
    registrations: ruRegistrations,
    support: ruSupport,
    monitoring: ruMonitoring,
    dictionaries: ruDictionaries,
    partners: ruPartners,
    approvals: ruApprovals,
    staff: ruStaff,
    moderation: ruModeration,
  },
  uz: {
    common: uzCommon,
    auth: uzAuth,
    funnel: uzFunnel,
    merchants: uzMerchants,
    registrations: uzRegistrations,
    support: uzSupport,
    monitoring: uzMonitoring,
    dictionaries: uzDictionaries,
    partners: uzPartners,
    approvals: uzApprovals,
    staff: uzStaff,
    moderation: uzModeration,
  },
} as const;

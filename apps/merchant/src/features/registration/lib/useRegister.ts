import { useMutation } from '@tanstack/react-query';
import { describeError, feedback, normalizePhone } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/features/auth/api';
import { profileApi } from '@/features/profile/api';
import { tokens } from '@/shared/api';
import { isSignCancelled, useSignature } from '@/shared/eds/useSignature';
import { registrationApi } from '../api';
import {
  FINISH_STATUSES,
  type CompleteResult,
  type RegistrationForm,
  type RegistrationSession,
} from '../types';
import { defaultLogin } from './names';

export interface Registered {
  result: CompleteResult;
  /** Access token of the new owner; null when they must sign in themselves (2FA, existing login). */
  token: string | null;
}

/**
 * «Зарегистрироваться»: the form goes into the application, the director signs the server's
 * document with the organisation's key, the application completes, and the new owner signs in
 * with the login and password just set. The logo follows once there is a cabinet to put it in.
 * A signed or approved application skips the form and the signature: it only needs the login.
 */
export function useRegister(session: RegistrationSession, logo: File | undefined) {
  const { t } = useTranslation('registration');
  const { sign } = useSignature();

  const signApplication = async (v: RegistrationForm) => {
    const brand = v.brand?.trim() ?? session.prefill.brand;
    const input = {
      name: v.name?.trim() ?? session.prefill.name,
      brand: brand || undefined,
      category: v.category ?? session.prefill.category,
      phone: normalizePhone(v.phone ?? session.prefill.phone),
      email: v.email?.trim() || undefined,
    };
    const { signature } = await sign({
      items: [t('signItems.application', { org: session.legalName })],
      taxId: session.inn,
      document: () =>
        registrationApi
          .signingDocument(session.id, input)
          .then((doc) => ({ id: null, text: doc.document, encoding: 'base64' as const })),
    });
    return signature;
  };

  return useMutation({
    meta: { silent: true },
    mutationFn: async (v: RegistrationForm): Promise<Registered> => {
      const login = v.login ?? defaultLogin(session.head);
      const password = v.password ?? '';
      const pkcs7 = FINISH_STATUSES.includes(session.status) ? undefined : await signApplication(v);
      const result = await registrationApi.complete(session.id, {
        pkcs7,
        login,
        password,
        platformOfferAccepted: !!v.accepted,
      });
      if (result.status !== 'registered') return { result, token: null };

      const auth = await authApi.login(result.login ?? login, password).catch(() => null);
      const token = auth?.next === 'done' ? auth.accessToken : null;
      if (token && logo && result.merchantId) {
        tokens.set(token);
        await profileApi.uploadLogo(result.merchantId, logo).catch(() => feedback.info(t('data.logoLater')));
      }
      return { result, token };
    },
    onError: (error) => {
      if (!isSignCancelled(error)) feedback.error(describeError(error));
    },
  });
}

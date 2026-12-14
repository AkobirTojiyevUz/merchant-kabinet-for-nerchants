import { createMockKit, createStore, fail } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import type { DefaultBodyType, HttpResponseResolver, PathParams } from 'msw';
import { env } from '@/config/env';
import { accessFor, type Access } from '@/shared/session/access';
import type { Me, Membership, MerchantContext, Permission, ProductStatus } from '@/shared/types/domain';
import type {
  Branch,
  BranchPublication,
  OfferSignatureState,
  Terminal,
  TerminalProduct,
} from '@/shared/types/entities';
import {
  createCoreSeed,
  type MemberRecord,
  type MerchantRecord,
  type StoredTerminal,
  type UserRecord,
} from './seed';

const store = createStore('uzcard-merchant.mock-core.v7', createCoreSeed);

/** Shared mock backend state: users, entities, staff, branches, terminals, offers, notifications. */
export const db = store.data;
export const persist = store.persist;

export const { api, secured, open } = createMockKit<UserRecord, null>({
  apiUrl: env.apiUrl,
  findUser: (id) => db.users.find((u) => u.id === id),
  allowed: () => true,
  persist,
});

/* ───────────── memberships & access ───────────── */

export const merchantById = (id: string) => db.merchants.find((m) => m.id === id);

export function toMembership(member: MemberRecord): Membership {
  const merchant = merchantById(member.merchantId)!;
  const role = db.roles.find((r) => r.id === member.roleId)!;
  const scopeLabel =
    member.scope === 'all'
      ? null
      : member.scope
          .map((id) => db.branches.find((b) => b.id === id)?.shortName)
          .filter(Boolean)
          .join(', ');
  return {
    merchantId: merchant.id,
    legalName: merchant.legalName,
    inn: merchant.inn,
    roleId: role.id,
    systemRole: role.system,
    roleName: role.name,
    permissions: role.permissions,
    scope: member.scope,
    scopeLabel,
    offerDeadline: pendingOffer(merchant.id)?.deadline ?? null,
  };
}

export function meOf(user: UserRecord): Me {
  return {
    id: user.id,
    fullName: user.fullName,
    shortName: user.shortName,
    phone: user.phone,
    login: user.login,
    email: user.email,
    twoFactor: user.twoFactor,
    memberships: db.members.filter((m) => m.userId === user.id && m.status === 'active').map(toMembership),
  };
}

export const memberOf = (user: UserRecord, merchantId: string) =>
  db.members.find((m) => m.userId === user.id && m.merchantId === merchantId && m.status === 'active');

export const inScope = (member: MemberRecord, branchId: string | null) =>
  member.scope === 'all' || (branchId !== null && member.scope.includes(branchId));

/* ───────────── offers ───────────── */

export function signatureState(
  merchantId: string,
  offerId: string,
): { state: OfferSignatureState; signedAt: string | null; docNumber: string | null } {
  const offer = db.offers.find((o) => o.id === offerId)!;
  const signed = db.signatures.find((s) => s.merchantId === merchantId && s.offerId === offerId);
  if (signed) return { state: 'signed', signedAt: signed.signedAt, docNumber: signed.docNumber };

  const newer = db.offers.some(
    (o) =>
      o.document === offer.document &&
      o.version > offer.version &&
      db.signatures.some((s) => s.merchantId === merchantId && s.offerId === o.id),
  );
  if (newer) return { state: 'archived', signedAt: null, docNumber: null };

  const usesDocument =
    offer.document === 'platform' ||
    db.signatures.some(
      (s) =>
        s.merchantId === merchantId && db.offers.find((o) => o.id === s.offerId)?.document === offer.document,
    );
  if (!usesDocument) return { state: 'notConnected', signedAt: null, docNumber: null };

  const overdue = offer.signDeadline && dayjs(offer.signDeadline).isBefore(dayjs());
  return { state: overdue ? 'overdue' : 'awaiting', signedAt: null, docNumber: null };
}

/** The newest offer version this entity still has to sign, if any. */
export function pendingOffer(merchantId: string): MerchantContext['pendingOffer'] {
  for (const offer of db.offers.filter((o) => o.signDeadline)) {
    const { state } = signatureState(merchantId, offer.id);
    if (state === 'awaiting' || state === 'overdue') {
      return {
        document: offer.document,
        version: offer.version,
        deadline: offer.signDeadline!,
        state: state === 'awaiting' ? 'signing' : 'expired',
      };
    }
  }
  return null;
}

/* ───────────── terminals & branches (server-side derivations) ───────────── */

function effective(
  product: TerminalProduct | null,
  merchant: MerchantRecord,
  expiredUzcard: boolean,
  isUzcard: boolean,
) {
  if (!product) return null;
  if (merchant.status === 'blocked' && product.status !== 'rejected') {
    return { ...product, status: 'suspended' as ProductStatus, reason: 'merchant_blocked' as const };
  }
  if (isUzcard && expiredUzcard && product.status === 'active') {
    return { ...product, status: 'suspended' as ProductStatus, reason: 'offer_expired' as const };
  }
  return product;
}

/** Terminal as the API returns it: suspension (blocked merchant / expired offer) applied. */
export function terminalView(t: StoredTerminal): Terminal {
  const merchant = merchantById(t.merchantId)!;
  const offer = pendingOffer(merchant.id);
  const expired = offer?.document === 'uzcard' && offer.state === 'expired';
  const { merchantId: _m, history: _h, ...rest } = t;
  return {
    ...rest,
    products: {
      uzcard: effective(t.products.uzcard, merchant, expired, true),
      islamic: t.products.islamic && {
        ...effective(t.products.islamic, merchant, false, false)!,
        conditions: t.products.islamic.conditions,
      },
    },
  };
}

export const terminalsOf = (merchantId: string) => db.terminals.filter((t) => t.merchantId === merchantId);

const ATTENTION: ProductStatus[] = ['error', 'suspended'];

export function needsAttention(t: Terminal) {
  return [t.products.uzcard, t.products.islamic].some((p) => p && ATTENTION.includes(p.status));
}

function publication(branch: (typeof db.branches)[number], merchant: MerchantRecord): BranchPublication {
  if (branch.archived) return { state: 'archived' };
  if (merchant.status === 'blocked') return { state: 'unpublished', reason: 'merchant_blocked' };
  if (branch.hidden) return { state: 'unpublished', reason: 'hidden' };
  if (!branch.hours.weekdays) return { state: 'unpublished', reason: 'no_hours' };
  if (!branch.location) return { state: 'unpublished', reason: 'no_location' };
  const live = terminalsOf(merchant.id)
    .filter((t) => t.branchId === branch.id)
    .map(terminalView)
    .some((t) => [t.products.uzcard, t.products.islamic].some((p) => p?.status === 'active'));
  return live ? { state: 'visible' } : { state: 'unpublished', reason: 'no_active_terminal' };
}

export function branchView(branch: (typeof db.branches)[number]): Branch {
  const merchant = merchantById(branch.merchantId)!;
  const { merchantId: _m, ...rest } = branch;
  return {
    ...rest,
    terminalIds: terminalsOf(merchant.id)
      .filter((t) => t.branchId === branch.id)
      .map((t) => t.tid),
    publication: publication(branch, merchant),
  };
}

export function contextOf(merchantId: string): MerchantContext {
  const merchant = merchantById(merchantId)!;
  const terminals = terminalsOf(merchantId).map(terminalView);
  const liveBranches = db.branches.filter((b) => b.merchantId === merchantId && !b.archived);
  const boundToLive = terminals.some((t) => liveBranches.some((b) => b.id === t.branchId));
  const anyConnected = terminals.some((t) => t.products.uzcard || t.products.islamic);
  const stage = !boundToLive ? 'branch' : merchant.preparedBy && !anyConnected ? 'connect' : null;

  return {
    id: merchant.id,
    legalName: merchant.legalName,
    inn: merchant.inn,
    tradeName: merchant.tradeName,
    status: merchant.status,
    block: merchant.block,
    pendingOffer: pendingOffer(merchantId),
    needsSetup: stage && {
      stage,
      branches: liveBranches.length,
      unboundTerminals: terminals.filter((t) => !t.branchId).length,
      preparedBy: merchant.preparedBy,
    },
    counters: {
      notifications: db.notifications.filter((n) => n.merchantId === merchantId && n.actionable && !n.read)
        .length,
      terminalsAttention: terminals.filter(needsAttention).length,
    },
    support: db.support,
  };
}

/* ───────────── merchant-scoped routes ───────────── */

export interface Need {
  permission?: Permission;
  ownerOnly?: boolean;
}

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
type Info<P extends PathParams> = Parameters<
  HttpResponseResolver<P & { merchantId: string }, DefaultBodyType>
>[0] & {
  user: UserRecord;
  member: MemberRecord;
  merchant: MerchantRecord;
  access: Access;
};

/**
 * Route under `/merchants/:merchantId/…`: checks the caller belongs to the
 * entity and has the needed permission, then hands over member, merchant and access.
 */
export function merchantRoute<P extends PathParams = PathParams>(
  method: Method,
  path: string,
  need: Need | null,
  resolver: (info: Info<P>) => ReturnType<HttpResponseResolver<P, DefaultBodyType>>,
) {
  return secured[method]<P & { merchantId: string }>(`/merchants/:merchantId${path}`, null, (info) => {
    const member = memberOf(info.user, info.params.merchantId);
    if (!member) return fail(403, 'forbidden', 'Not a member of this entity');
    const access = accessFor(toMembership(member));
    if (need?.ownerOnly && !access.isOwner) return fail(403, 'owner_only', 'Only the owner can do this');
    if (need?.permission && !access.has(need.permission)) return fail(403, 'forbidden', 'Forbidden');
    return resolver({ ...info, member, merchant: merchantById(member.merchantId)!, access });
  });
}

export const signer = (user: UserRecord) => user.shortName;

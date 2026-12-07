import { and, count, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { pgDb } from '../../src/db/index.ts';
import {
  auditLogs,
  creditLedger,
  documents,
  donors,
  mandals,
  memberInvites,
  members,
  paymentOrders,
  pendingVarganis,
  receipts,
  transactions,
  users,
  utsavs,
} from '../../src/db/schema.ts';
import {
  DocumentCategory,
  IAuditLog,
  ICreditLedgerEntry,
  IDocument,
  IDonor,
  IMandal,
  IMember,
  IMemberInvite,
  IPaymentOrder,
  IPendingVargani,
  IReceipt,
  ITransaction,
  IUser,
  IUtsav,
  MemberStatus,
  PaymentMode,
  PendingStatus,
  ReceiptTemplateType,
  TransactionStatus,
  TransactionType,
  UserRole,
  UtsavStatus,
} from '../types/index.ts';
import { getSeedData } from '../seedData.ts';
import { getPlanEntitlements, normalizePlanId, PLAN_ORDER } from '../utils/planEntitlements.ts';

let hasVerifiedSeed = false;
let seedInFlight: Promise<void> | null = null;

function mapMandalRow(row: typeof mandals.$inferSelect): IMandal {
  return {
    id: row.id,
    name: row.name,
    mandalCode: row.mandalCode,
    logo: row.logo ?? undefined,
    logoUrl: row.logoUrl ?? undefined,
    address: row.address,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    establishedYear: row.establishedYear,
    registrationNumber: row.registrationNumber ?? undefined,
    contactNumber: row.contactNumber,
    whatsappNumber: row.whatsappNumber ?? undefined,
    email: row.email ?? undefined,
    description: row.description ?? undefined,
    upiId: row.upiId ?? undefined,
    merchantName: row.merchantName ?? undefined,
    paymentNote: row.paymentNote ?? undefined,
    receiptPrefix: row.receiptPrefix,
    receiptLanguage: (row.receiptLanguage as 'en' | 'mr' | 'hi') || 'mr',
    receiptHeader: row.receiptHeader ?? undefined,
    receiptSubtitle: row.receiptSubtitle ?? undefined,
    receiptFooter: row.receiptFooter ?? undefined,
    authorizedSignatory: row.authorizedSignatory ?? undefined,
    billing: {
      receiptCredits: row.receiptCredits,
      totalCreditsPurchased: row.totalCreditsPurchased,
      creditsUsed: row.creditsUsed,
      activeTemplate: (row.activeTemplate as ReceiptTemplateType) || 'classic',
      unlockedTemplates: (row.unlockedTemplates as ReceiptTemplateType[]) || ['classic'],
      currentPlanId: row.currentPlanId || 'FREE',
    },
    automationConfig: row.automationConfig ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapUserRow(row: typeof users.$inferSelect): IUser & { uid?: string } {
  return {
    id: row.id,
    uid: row.uid,
    fullName: row.fullName,
    name: row.name ?? row.fullName,
    email: row.email,
    mobile: row.mobile,
    phone: row.phone ?? row.mobile,
    passwordHash: row.passwordHash ?? undefined,
    role: row.role as UserRole,
    mandalId: row.mandalId,
    designation: row.designation ?? undefined,
    isActive: row.isActive,
    googleId: row.googleId ?? undefined,
    avatarUrl: row.avatarUrl ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapUtsavRow(row: typeof utsavs.$inferSelect): IUtsav {
  return {
    id: row.id,
    mandalId: row.mandalId,
    name: row.name,
    description: row.description ?? undefined,
    startDate: row.startDate,
    endDate: row.endDate,
    status: row.status as UtsavStatus,
    budget: row.budget,
    banner: row.banner ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapDonorRow(row: typeof donors.$inferSelect): IDonor {
  return {
    id: row.id,
    mandalId: row.mandalId,
    fullName: row.fullName,
    mobile: row.mobile,
    email: row.email ?? undefined,
    address: row.address ?? undefined,
    panNumber: row.panNumber ?? undefined,
    notes: row.notes ?? undefined,
    totalDonation: row.totalDonation,
    donationCount: row.donationCount,
    lastDonationDate: row.lastDonationDate,
    contactPreference: (row.contactPreference as IDonor['contactPreference']) ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapTransactionRow(row: typeof transactions.$inferSelect): ITransaction {
  return {
    id: row.id,
    mandalId: row.mandalId,
    utsavId: row.utsavId,
    type: row.type as TransactionType,
    amount: row.amount,
    amountInPaise: row.amountInPaise,
    head: row.head,
    paymentMode: row.paymentMode as PaymentMode,
    date: row.date,
    donorId: row.donorId ?? undefined,
    donorName: row.donorName ?? undefined,
    donorMobile: row.donorMobile ?? undefined,
    vendorName: row.vendorName ?? undefined,
    collectorId: row.collectorId ?? undefined,
    collectorName: row.collectorName ?? undefined,
    receiptNumber: row.receiptNumber ?? undefined,
    receiptId: row.receiptId ?? undefined,
    notes: row.notes ?? undefined,
    attachmentUrl: row.attachmentUrl ?? undefined,
    status: row.status as TransactionStatus,
    voidReason: row.voidReason ?? undefined,
    voidBy: row.voidBy ?? undefined,
    voidAt: row.voidAt ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapReceiptRow(row: typeof receipts.$inferSelect): IReceipt {
  return {
    id: row.id,
    mandalId: row.mandalId,
    utsavId: row.utsavId,
    transactionId: row.transactionId,
    receiptNumber: row.receiptNumber,
    donorName: row.donorName,
    donorMobile: row.donorMobile ?? undefined,
    donorEmail: row.donorEmail ?? undefined,
    donorAddress: row.donorAddress ?? undefined,
    donorPan: row.donorPan ?? undefined,
    amount: row.amount,
    amountInWordsEn: row.amountInWordsEn,
    amountInWordsMr: row.amountInWordsMr,
    amountInWordsHi: row.amountInWordsHi,
    purpose: row.purpose,
    paymentMode: row.paymentMode as PaymentMode,
    transactionRef: row.transactionRef ?? undefined,
    collectorName: row.collectorName,
    collectorId: row.collectorId ?? undefined,
    date: row.date,
    templateStyle: (row.templateStyle as ReceiptTemplateType) || 'classic',
    verificationCode: row.verificationCode,
    qrPayload: row.qrPayload ?? undefined,
    createdAt: row.createdAt,
  };
}

function mapPendingRow(row: typeof pendingVarganis.$inferSelect): IPendingVargani {
  return {
    id: row.id,
    mandalId: row.mandalId,
    utsavId: row.utsavId,
    personName: row.personName,
    mobile: row.mobile,
    expectedAmount: row.expectedAmount,
    dueDate: row.dueDate ?? undefined,
    collectorId: row.collectorId ?? undefined,
    collectorName: row.collectorName ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status as PendingStatus,
    convertedTransactionId: row.convertedTransactionId ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapMemberRow(row: typeof members.$inferSelect): IMember {
  return {
    id: row.id,
    mandalId: row.mandalId,
    userId: row.userId ?? undefined,
    name: row.name,
    mobile: row.mobile,
    email: row.email ?? undefined,
    role: row.role as UserRole,
    designation: row.designation ?? undefined,
    status: row.status as MemberStatus,
    joinedDate: row.joinedDate,
    lastActivity: row.lastActivity ?? undefined,
    invitedBy: row.invitedBy ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapInviteRow(row: typeof memberInvites.$inferSelect): IMemberInvite {
  return {
    id: row.id,
    mandalId: row.mandalId,
    code: row.code,
    role: row.role as UserRole,
    designation: row.designation ?? undefined,
    createdBy: row.createdBy,
    createdByName: row.createdByName,
    expiresAt: row.expiresAt,
    maxUses: row.maxUses,
    usedCount: row.usedCount,
    isRevoked: row.isRevoked,
    createdAt: row.createdAt,
  };
}

function mapPaymentOrderRow(row: typeof paymentOrders.$inferSelect): IPaymentOrder {
  return {
    id: row.id,
    orderId: row.orderId,
    mandalId: row.mandalId,
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    type: row.type as 'CREDIT_PACK' | 'TEMPLATE_UNLOCK',
    packageId: row.packageId,
    amount: row.amount,
    amountInPaise: row.amountInPaise,
    currency: row.currency,
    status: row.status as IPaymentOrder['status'],
    razorpayPaymentId: row.razorpayPaymentId ?? undefined,
    razorpaySignature: row.razorpaySignature ?? undefined,
    creditsAdded: row.creditsAdded ?? undefined,
    templateUnlocked: (row.templateUnlocked as ReceiptTemplateType) ?? undefined,
    invoiceNumber: row.invoiceNumber ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapLedgerRow(row: typeof creditLedger.$inferSelect): ICreditLedgerEntry {
  return {
    id: row.id,
    mandalId: row.mandalId,
    type: row.type as ICreditLedgerEntry['type'],
    amount: row.amount,
    balanceAfter: row.balanceAfter,
    reason: row.reason,
    referenceId: row.referenceId ?? undefined,
    userId: row.userId ?? undefined,
    userName: row.userName ?? undefined,
    createdAt: row.createdAt,
  };
}

function mapDocumentRow(row: typeof documents.$inferSelect): IDocument {
  return {
    id: row.id,
    mandalId: row.mandalId,
    title: row.title,
    category: row.category as DocumentCategory,
    fileUrl: row.fileUrl,
    fileSize: row.fileSize ?? undefined,
    fileType: row.fileType ?? undefined,
    tags: row.tags ?? undefined,
    notes: row.notes ?? undefined,
    uploadedBy: row.uploadedBy ?? undefined,
    uploadedByName: row.uploadedByName ?? undefined,
    uploadedAt: row.uploadedAt,
    createdAt: row.createdAt ?? row.uploadedAt,
  };
}

function mapAuditRow(row: typeof auditLogs.$inferSelect): IAuditLog {
  return {
    id: row.id,
    mandalId: row.mandalId,
    userId: row.userId,
    userName: row.userName,
    userRole: row.userRole as UserRole,
    action: row.action,
    entityType: row.entityType ?? undefined,
    entity: row.entity ?? row.entityType ?? undefined,
    entityId: row.entityId ?? undefined,
    details: row.details,
    ipAddress: row.ipAddress ?? undefined,
    timestamp: row.timestamp,
  };
}

export async function initDatabase() {
  // No eager startup queries or connection probes. Pool connects lazily on first request.
  console.log('✅ PostgreSQL Drizzle repository initialized (lazy Cloud SQL pool).');
}

export async function seedDefaultData(forceReset = true) {
  try {
    const seed = await getSeedData();

    await pgDb.transaction(async (tx) => {
      if (forceReset) {
        await tx.delete(auditLogs);
        await tx.delete(creditLedger);
        await tx.delete(paymentOrders);
        await tx.delete(memberInvites);
        await tx.delete(documents);
        await tx.delete(pendingVarganis);
        await tx.delete(receipts);
        await tx.delete(transactions);
        await tx.delete(donors);
        await tx.delete(members);
        await tx.delete(utsavs);
        await tx.delete(users);
        await tx.delete(mandals);
      }

      await tx
        .insert(mandals)
        .values({
          id: seed.mandal.id,
          name: seed.mandal.name,
          mandalCode: seed.mandal.mandalCode,
          logo: seed.mandal.logo ?? null,
          logoUrl: seed.mandal.logoUrl ?? null,
          address: seed.mandal.address,
          city: seed.mandal.city,
          state: seed.mandal.state,
          pincode: seed.mandal.pincode,
          establishedYear: seed.mandal.establishedYear,
          registrationNumber: seed.mandal.registrationNumber ?? null,
          contactNumber: seed.mandal.contactNumber,
          whatsappNumber: seed.mandal.whatsappNumber ?? null,
          email: seed.mandal.email ?? null,
          description: seed.mandal.description ?? null,
          upiId: seed.mandal.upiId ?? null,
          merchantName: seed.mandal.merchantName ?? null,
          paymentNote: seed.mandal.paymentNote ?? null,
          receiptPrefix: seed.mandal.receiptPrefix,
          receiptLanguage: seed.mandal.receiptLanguage,
          receiptHeader: seed.mandal.receiptHeader ?? null,
          receiptSubtitle: seed.mandal.receiptSubtitle ?? null,
          receiptFooter: seed.mandal.receiptFooter ?? null,
          authorizedSignatory: seed.mandal.authorizedSignatory ?? null,
          receiptCredits: seed.mandal.billing.receiptCredits,
          totalCreditsPurchased: seed.mandal.billing.totalCreditsPurchased,
          creditsUsed: seed.mandal.billing.creditsUsed,
          activeTemplate: seed.mandal.billing.activeTemplate,
          unlockedTemplates: seed.mandal.billing.unlockedTemplates,
          currentPlanId: seed.mandal.billing.currentPlanId,
          automationConfig: seed.mandal.automationConfig ?? null,
          createdAt: seed.mandal.createdAt,
          updatedAt: seed.mandal.updatedAt,
        })
        .onConflictDoNothing();

      for (const u of seed.users) {
        await tx
          .insert(users)
          .values({
            id: u.id,
            uid: u.googleId || u.id,
            fullName: u.fullName,
            name: u.name ?? u.fullName,
            email: u.email.toLowerCase().trim(),
            mobile: u.mobile,
            phone: u.phone ?? u.mobile,
            passwordHash: u.passwordHash ?? null,
            role: u.role,
            mandalId: u.mandalId,
            designation: u.designation ?? null,
            isActive: u.isActive ?? true,
            googleId: u.googleId ?? null,
            avatarUrl: u.avatarUrl ?? null,
            createdAt: u.createdAt,
            updatedAt: u.updatedAt,
          })
          .onConflictDoNothing();
      }

      for (const ut of seed.utsavs) {
        await tx
          .insert(utsavs)
          .values({
            id: ut.id,
            mandalId: ut.mandalId,
            name: ut.name,
            description: ut.description ?? null,
            startDate: ut.startDate,
            endDate: ut.endDate,
            status: ut.status,
            budget: ut.budget,
            banner: ut.banner ?? null,
            createdAt: ut.createdAt,
            updatedAt: ut.updatedAt,
          })
          .onConflictDoNothing();
      }

      for (const m of seed.members) {
        await tx
          .insert(members)
          .values({
            id: m.id,
            mandalId: m.mandalId,
            userId: m.userId ?? null,
            name: m.name,
            mobile: m.mobile,
            email: m.email ?? null,
            role: m.role,
            designation: m.designation ?? null,
            status: m.status,
            joinedDate: m.joinedDate,
            lastActivity: m.lastActivity ?? null,
            invitedBy: m.invitedBy ?? null,
            createdAt: m.createdAt,
            updatedAt: m.updatedAt,
          })
          .onConflictDoNothing();
      }

      for (const d of seed.donors) {
        await tx
          .insert(donors)
          .values({
            id: d.id,
            mandalId: d.mandalId,
            fullName: d.fullName,
            mobile: d.mobile,
            email: d.email ?? null,
            address: d.address ?? null,
            panNumber: d.panNumber ?? null,
            notes: d.notes ?? null,
            totalDonation: d.totalDonation,
            donationCount: d.donationCount,
            lastDonationDate: d.lastDonationDate,
            contactPreference: d.contactPreference ?? null,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          })
          .onConflictDoNothing();
      }

      for (const t of seed.transactions) {
        await tx
          .insert(transactions)
          .values({
            id: t.id,
            mandalId: t.mandalId,
            utsavId: t.utsavId,
            type: t.type,
            amount: t.amount,
            amountInPaise: t.amountInPaise,
            head: t.head,
            paymentMode: t.paymentMode,
            date: t.date,
            donorId: t.donorId ?? null,
            donorName: t.donorName ?? null,
            donorMobile: t.donorMobile ?? null,
            vendorName: t.vendorName ?? null,
            collectorId: t.collectorId ?? null,
            collectorName: t.collectorName ?? null,
            receiptNumber: t.receiptNumber ?? null,
            receiptId: t.receiptId ?? null,
            notes: t.notes ?? null,
            attachmentUrl: t.attachmentUrl ?? null,
            status: t.status,
            voidReason: t.voidReason ?? null,
            voidBy: t.voidBy ?? null,
            voidAt: t.voidAt ?? null,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt,
          })
          .onConflictDoNothing();
      }

      for (const r of seed.receipts) {
        await tx
          .insert(receipts)
          .values({
            id: r.id,
            mandalId: r.mandalId,
            utsavId: r.utsavId,
            transactionId: r.transactionId,
            receiptNumber: r.receiptNumber,
            donorName: r.donorName,
            donorMobile: r.donorMobile ?? null,
            donorEmail: r.donorEmail ?? null,
            donorAddress: r.donorAddress ?? null,
            donorPan: r.donorPan ?? null,
            amount: r.amount,
            amountInWordsEn: r.amountInWordsEn,
            amountInWordsMr: r.amountInWordsMr,
            amountInWordsHi: r.amountInWordsHi,
            purpose: r.purpose,
            paymentMode: r.paymentMode,
            transactionRef: r.transactionRef ?? null,
            collectorName: r.collectorName,
            collectorId: r.collectorId ?? null,
            date: r.date,
            templateStyle: r.templateStyle ?? 'classic',
            verificationCode: r.verificationCode,
            qrPayload: r.qrPayload ?? null,
            createdAt: r.createdAt,
          })
          .onConflictDoNothing();
      }

      for (const p of seed.pendingVarganis) {
        await tx
          .insert(pendingVarganis)
          .values({
            id: p.id,
            mandalId: p.mandalId,
            utsavId: p.utsavId,
            personName: p.personName,
            mobile: p.mobile,
            expectedAmount: p.expectedAmount,
            dueDate: p.dueDate ?? null,
            collectorId: p.collectorId ?? null,
            collectorName: p.collectorName ?? null,
            notes: p.notes ?? null,
            status: p.status,
            convertedTransactionId: p.convertedTransactionId ?? null,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
          })
          .onConflictDoNothing();
      }

      for (const doc of seed.documents) {
        await tx
          .insert(documents)
          .values({
            id: doc.id,
            mandalId: doc.mandalId,
            title: doc.title,
            category: doc.category,
            fileUrl: doc.fileUrl,
            fileSize: doc.fileSize ?? null,
            fileType: doc.fileType ?? null,
            tags: doc.tags ?? null,
            notes: doc.notes ?? null,
            uploadedBy: doc.uploadedBy ?? null,
            uploadedByName: doc.uploadedByName ?? null,
            uploadedAt: doc.uploadedAt || doc.createdAt || new Date().toISOString(),
            createdAt: doc.createdAt || doc.uploadedAt || new Date().toISOString(),
          })
          .onConflictDoNothing();
      }

      await tx
        .insert(creditLedger)
        .values({
          id: 'led-init-001',
          mandalId: seed.mandal.id,
          type: 'CREDIT',
          amount: 30,
          balanceAfter: 30,
          reason: 'Free Tier Welcome Grant (30 one-time receipts)',
          referenceId: null,
          userId: null,
          userName: 'System',
          createdAt: new Date('2026-01-01T00:00:00Z').toISOString(),
        })
        .onConflictDoNothing();

      for (const a of seed.auditLogs) {
        await tx
          .insert(auditLogs)
          .values({
            id: a.id,
            mandalId: a.mandalId,
            userId: a.userId,
            userName: a.userName,
            userRole: a.userRole,
            action: a.action,
            entityType: a.entityType ?? a.entity ?? 'System',
            entity: a.entity ?? a.entityType ?? 'System',
            entityId: a.entityId ?? null,
            details: a.details,
            ipAddress: a.ipAddress ?? null,
            timestamp: a.timestamp,
          })
          .onConflictDoNothing();
      }
    });

    hasVerifiedSeed = true;
    console.log('✅ PostgreSQL Cloud SQL seeded with Navdurga Mandal & SaaS billing.');
  } catch (err) {
    console.error('Failed to seed PostgreSQL database:', err);
    throw new Error('Failed to seed PostgreSQL database.', { cause: err });
  }
}

async function ensureSeeded(): Promise<void> {
  if (hasVerifiedSeed) return;
  if (!seedInFlight) {
    seedInFlight = (async () => {
      try {
        const [{ value }] = await pgDb.select({ value: count() }).from(mandals);
        if (Number(value) === 0) {
          await seedDefaultData(false);
        }
        hasVerifiedSeed = true;
      } catch (err) {
        console.error('Lazy seed check failed:', err);
        throw new Error('Database initialization failed.', { cause: err });
      } finally {
        seedInFlight = null;
      }
    })();
  }
  await seedInFlight;
}

export const db = {
  isPostgres: () => true,
  isMongo: () => false,

  users: {
    find: async (predicate?: (u: IUser) => boolean): Promise<IUser[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(users);
        const mapped = rows.map(mapUserRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch users.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IUser | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(users).where(eq(users.id, id)).limit(1);
        return rows[0] ? mapUserRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch user by ID.', { cause: err });
      }
    },
    findByUidOrEmail: async (uid: string, email?: string): Promise<IUser | undefined> => {
      try {
        await ensureSeeded();
        const all = await pgDb.select().from(users);
        const cleanEmail = email?.toLowerCase().trim();
        const match = all.find(
          (u) => u.uid === uid || u.googleId === uid || (cleanEmail && u.email.toLowerCase() === cleanEmail)
        );
        return match ? mapUserRow(match) : undefined;
      } catch (err) {
        throw new Error('Failed to query user by identity.', { cause: err });
      }
    },
    findByEmailOrMobile: async (identifier: string): Promise<IUser | null> => {
      if (!identifier) return null;
      try {
        await ensureSeeded();
        const clean = identifier.trim().toLowerCase();
        const digits = identifier.replace(/\D/g, '');
        const rows = await pgDb.select().from(users);

        // Pass 1: Strict exact email or mobile match
        const exactMatch = rows.find((u) => {
          if (u.email && u.email.toLowerCase() === clean) return true;
          if (digits.length >= 7 && u.mobile && u.mobile.replace(/\D/g, '') === digits) return true;
          return false;
        });
        if (exactMatch) return mapUserRow(exactMatch);

        // Pass 2: Shorthand username fallback only when input is not an email address
        if (!clean.includes('@') && clean.length >= 3) {
          const shorthandMatch = rows.find((u) => {
            if (
              u.fullName &&
              u.fullName.toLowerCase().replace(/[^a-z0-9]/g, '') === clean.replace(/[^a-z0-9]/g, '')
            ) {
              return true;
            }
            if (clean === 'treasurer' && u.role === 'TREASURER') return true;
            if (clean === 'collector' && u.role === 'COLLECTOR') return true;
            if (clean === 'president' && u.role === 'MANDAL_ADMIN') return true;
            if (clean === 'superadmin' && u.role === 'SUPER_ADMIN') return true;
            return false;
          });
          if (shorthandMatch) return mapUserRow(shorthandMatch);
        }

        return null;
      } catch (err) {
        throw new Error('Failed to look up user.', { cause: err });
      }
    },
    create: async (user: IUser & { uid?: string }): Promise<IUser> => {
      try {
        await ensureSeeded();
        const now = new Date().toISOString();
        const [inserted] = await pgDb
          .insert(users)
          .values({
            id: user.id,
            uid: user.uid || user.googleId || user.id,
            fullName: user.fullName,
            name: user.name ?? user.fullName,
            email: user.email.toLowerCase().trim(),
            mobile: user.mobile,
            phone: user.phone ?? user.mobile,
            passwordHash: user.passwordHash ?? null,
            role: user.role,
            mandalId: user.mandalId,
            designation: user.designation ?? null,
            isActive: user.isActive ?? true,
            googleId: user.googleId ?? null,
            avatarUrl: user.avatarUrl ?? null,
            createdAt: user.createdAt || now,
            updatedAt: user.updatedAt || now,
          })
          .returning();
        return mapUserRow(inserted);
      } catch (err) {
        throw new Error('Failed to create user.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IUser> & { uid?: string }): Promise<IUser | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof users.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.uid !== undefined) patch.uid = updates.uid;
        if (updates.fullName !== undefined) {
          patch.fullName = updates.fullName;
          patch.name = updates.name ?? updates.fullName;
        }
        if (updates.name !== undefined) patch.name = updates.name;
        if (updates.email !== undefined) patch.email = updates.email.toLowerCase().trim();
        if (updates.mobile !== undefined) {
          patch.mobile = updates.mobile;
          patch.phone = updates.phone ?? updates.mobile;
        }
        if (updates.phone !== undefined) patch.phone = updates.phone;
        if (updates.passwordHash !== undefined) patch.passwordHash = updates.passwordHash;
        if (updates.role !== undefined) patch.role = updates.role;
        if (updates.mandalId !== undefined) patch.mandalId = updates.mandalId;
        if (updates.designation !== undefined) patch.designation = updates.designation;
        if (updates.isActive !== undefined) patch.isActive = updates.isActive;
        if (updates.googleId !== undefined) patch.googleId = updates.googleId;
        if (updates.avatarUrl !== undefined) patch.avatarUrl = updates.avatarUrl;

        const [updated] = await pgDb.update(users).set(patch).where(eq(users.id, id)).returning();
        return updated ? mapUserRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update user.', { cause: err });
      }
    },
  },

  mandals: {
    find: async (predicate?: (m: IMandal) => boolean): Promise<IMandal[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(mandals);
        const mapped = rows.map(mapMandalRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch mandals.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IMandal | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(mandals).where(eq(mandals.id, id)).limit(1);
        return rows[0] ? mapMandalRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch mandal.', { cause: err });
      }
    },
    findByCode: async (code: string): Promise<IMandal | undefined> => {
      try {
        await ensureSeeded();
        const target = code.toUpperCase().trim();
        const rows = await pgDb.select().from(mandals);
        const match = rows.find((m) => m.mandalCode.toUpperCase() === target);
        return match ? mapMandalRow(match) : undefined;
      } catch (err) {
        throw new Error('Failed to look up mandal code.', { cause: err });
      }
    },
    create: async (mandal: IMandal): Promise<IMandal> => {
      try {
        await ensureSeeded();
        const now = new Date().toISOString();
        const [inserted] = await pgDb
          .insert(mandals)
          .values({
            id: mandal.id,
            name: mandal.name,
            mandalCode: mandal.mandalCode,
            logo: mandal.logo ?? null,
            logoUrl: mandal.logoUrl ?? null,
            address: mandal.address,
            city: mandal.city,
            state: mandal.state,
            pincode: mandal.pincode,
            establishedYear: mandal.establishedYear,
            registrationNumber: mandal.registrationNumber ?? null,
            contactNumber: mandal.contactNumber,
            whatsappNumber: mandal.whatsappNumber ?? null,
            email: mandal.email ?? null,
            description: mandal.description ?? null,
            upiId: mandal.upiId ?? null,
            merchantName: mandal.merchantName ?? null,
            paymentNote: mandal.paymentNote ?? null,
            receiptPrefix: mandal.receiptPrefix || 'MD-2026',
            receiptLanguage: mandal.receiptLanguage || 'mr',
            receiptHeader: mandal.receiptHeader ?? null,
            receiptSubtitle: mandal.receiptSubtitle ?? null,
            receiptFooter: mandal.receiptFooter ?? null,
            authorizedSignatory: mandal.authorizedSignatory ?? null,
            receiptCredits: mandal.billing?.receiptCredits ?? 30,
            totalCreditsPurchased: mandal.billing?.totalCreditsPurchased ?? 30,
            creditsUsed: mandal.billing?.creditsUsed ?? 0,
            activeTemplate: mandal.billing?.activeTemplate ?? 'classic',
            unlockedTemplates: mandal.billing?.unlockedTemplates ?? ['classic'],
            currentPlanId: mandal.billing?.currentPlanId ?? 'FREE',
            automationConfig: mandal.automationConfig ?? null,
            createdAt: mandal.createdAt || now,
            updatedAt: mandal.updatedAt || now,
          })
          .returning();
        return mapMandalRow(inserted);
      } catch (err) {
        throw new Error('Failed to create mandal.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IMandal>): Promise<IMandal | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof mandals.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.name !== undefined) patch.name = updates.name;
        if (updates.mandalCode !== undefined) patch.mandalCode = updates.mandalCode;
        if (updates.logo !== undefined) patch.logo = updates.logo;
        if (updates.logoUrl !== undefined) patch.logoUrl = updates.logoUrl;
        if (updates.address !== undefined) patch.address = updates.address;
        if (updates.city !== undefined) patch.city = updates.city;
        if (updates.state !== undefined) patch.state = updates.state;
        if (updates.pincode !== undefined) patch.pincode = updates.pincode;
        if (updates.establishedYear !== undefined) patch.establishedYear = Number(updates.establishedYear);
        if (updates.registrationNumber !== undefined) patch.registrationNumber = updates.registrationNumber;
        if (updates.contactNumber !== undefined) patch.contactNumber = updates.contactNumber;
        if (updates.whatsappNumber !== undefined) patch.whatsappNumber = updates.whatsappNumber;
        if (updates.email !== undefined) patch.email = updates.email;
        if (updates.description !== undefined) patch.description = updates.description;
        if (updates.upiId !== undefined) patch.upiId = updates.upiId;
        if (updates.merchantName !== undefined) patch.merchantName = updates.merchantName;
        if (updates.paymentNote !== undefined) patch.paymentNote = updates.paymentNote;
        if (updates.receiptPrefix !== undefined) patch.receiptPrefix = updates.receiptPrefix;
        if (updates.receiptLanguage !== undefined) patch.receiptLanguage = updates.receiptLanguage;
        if (updates.receiptHeader !== undefined) patch.receiptHeader = updates.receiptHeader;
        if (updates.receiptSubtitle !== undefined) patch.receiptSubtitle = updates.receiptSubtitle;
        if (updates.receiptFooter !== undefined) patch.receiptFooter = updates.receiptFooter;
        if (updates.authorizedSignatory !== undefined) patch.authorizedSignatory = updates.authorizedSignatory;

        if (updates.billing) {
          if (updates.billing.receiptCredits !== undefined) patch.receiptCredits = updates.billing.receiptCredits;
          if (updates.billing.totalCreditsPurchased !== undefined) patch.totalCreditsPurchased = updates.billing.totalCreditsPurchased;
          if (updates.billing.creditsUsed !== undefined) patch.creditsUsed = updates.billing.creditsUsed;
          if (updates.billing.activeTemplate !== undefined) patch.activeTemplate = updates.billing.activeTemplate;
          if (updates.billing.unlockedTemplates !== undefined) patch.unlockedTemplates = updates.billing.unlockedTemplates;
          if (updates.billing.currentPlanId !== undefined) patch.currentPlanId = updates.billing.currentPlanId;
        }
        if (updates.automationConfig !== undefined) patch.automationConfig = updates.automationConfig;

        const [updated] = await pgDb.update(mandals).set(patch).where(eq(mandals.id, id)).returning();
        return updated ? mapMandalRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update mandal.', { cause: err });
      }
    },
  },

  utsavs: {
    find: async (predicate?: (u: IUtsav) => boolean): Promise<IUtsav[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(utsavs);
        const mapped = rows.map(mapUtsavRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch utsavs.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IUtsav[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(utsavs).where(eq(utsavs.mandalId, mandalId));
        return rows.map(mapUtsavRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal utsavs.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IUtsav | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(utsavs).where(eq(utsavs.id, id)).limit(1);
        return rows[0] ? mapUtsavRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch utsav.', { cause: err });
      }
    },
    create: async (utsav: IUtsav): Promise<IUtsav> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(utsavs)
          .values({
            id: utsav.id,
            mandalId: utsav.mandalId,
            name: utsav.name,
            description: utsav.description ?? null,
            startDate: utsav.startDate,
            endDate: utsav.endDate,
            status: utsav.status,
            budget: utsav.budget,
            banner: utsav.banner ?? null,
            createdAt: utsav.createdAt,
            updatedAt: utsav.updatedAt,
          })
          .returning();
        return mapUtsavRow(inserted);
      } catch (err) {
        throw new Error('Failed to create utsav.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IUtsav>): Promise<IUtsav | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof utsavs.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.name !== undefined) patch.name = updates.name;
        if (updates.description !== undefined) patch.description = updates.description;
        if (updates.startDate !== undefined) patch.startDate = updates.startDate;
        if (updates.endDate !== undefined) patch.endDate = updates.endDate;
        if (updates.status !== undefined) patch.status = updates.status;
        if (updates.budget !== undefined) patch.budget = Number(updates.budget);
        if (updates.banner !== undefined) patch.banner = updates.banner;

        const [updated] = await pgDb.update(utsavs).set(patch).where(eq(utsavs.id, id)).returning();
        return updated ? mapUtsavRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update utsav.', { cause: err });
      }
    },
    delete: async (id: string): Promise<boolean> => {
      try {
        await ensureSeeded();
        const deleted = await pgDb.delete(utsavs).where(eq(utsavs.id, id)).returning({ id: utsavs.id });
        return deleted.length > 0;
      } catch (err) {
        throw new Error('Failed to delete utsav.', { cause: err });
      }
    },
  },

  donors: {
    find: async (predicate?: (d: IDonor) => boolean): Promise<IDonor[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(donors);
        const mapped = rows.map(mapDonorRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch donors.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IDonor[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(donors).where(eq(donors.mandalId, mandalId));
        return rows.map(mapDonorRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal donors.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IDonor | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(donors).where(eq(donors.id, id)).limit(1);
        return rows[0] ? mapDonorRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch donor.', { cause: err });
      }
    },
    findByMobile: async (mandalId: string, mobile: string): Promise<IDonor | undefined> => {
      try {
        await ensureSeeded();
        const cleanDigits = mobile.replace(/\D/g, '');
        if (!cleanDigits) return undefined;
        const rows = await pgDb.select().from(donors).where(eq(donors.mandalId, mandalId));
        const match = rows.find((d) => d.mobile.replace(/\D/g, '') === cleanDigits);
        return match ? mapDonorRow(match) : undefined;
      } catch (err) {
        throw new Error('Failed to look up donor by mobile.', { cause: err });
      }
    },
    create: async (donor: IDonor): Promise<IDonor> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(donors)
          .values({
            id: donor.id,
            mandalId: donor.mandalId,
            fullName: donor.fullName,
            mobile: donor.mobile,
            email: donor.email ?? null,
            address: donor.address ?? null,
            panNumber: donor.panNumber ?? null,
            notes: donor.notes ?? null,
            totalDonation: donor.totalDonation,
            donationCount: donor.donationCount,
            lastDonationDate: donor.lastDonationDate,
            contactPreference: donor.contactPreference ?? null,
            createdAt: donor.createdAt,
            updatedAt: donor.updatedAt,
          })
          .returning();
        return mapDonorRow(inserted);
      } catch (err) {
        throw new Error('Failed to create donor.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IDonor>): Promise<IDonor | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof donors.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.fullName !== undefined) patch.fullName = updates.fullName;
        if (updates.mobile !== undefined) patch.mobile = updates.mobile;
        if (updates.email !== undefined) patch.email = updates.email;
        if (updates.address !== undefined) patch.address = updates.address;
        if (updates.panNumber !== undefined) patch.panNumber = updates.panNumber;
        if (updates.notes !== undefined) patch.notes = updates.notes;
        if (updates.totalDonation !== undefined) patch.totalDonation = updates.totalDonation;
        if (updates.donationCount !== undefined) patch.donationCount = updates.donationCount;
        if (updates.lastDonationDate !== undefined) patch.lastDonationDate = updates.lastDonationDate;
        if (updates.contactPreference !== undefined) patch.contactPreference = updates.contactPreference;

        const [updated] = await pgDb.update(donors).set(patch).where(eq(donors.id, id)).returning();
        return updated ? mapDonorRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update donor.', { cause: err });
      }
    },
  },

  transactions: {
    find: async (predicate?: (t: ITransaction) => boolean): Promise<ITransaction[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(transactions);
        const mapped = rows.map(mapTransactionRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch transactions.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string, utsavId?: string): Promise<ITransaction[]> => {
      try {
        await ensureSeeded();
        const whereClause = utsavId
          ? and(eq(transactions.mandalId, mandalId), eq(transactions.utsavId, utsavId))
          : eq(transactions.mandalId, mandalId);
        const rows = await pgDb.select().from(transactions).where(whereClause);
        return rows.map(mapTransactionRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal transactions.', { cause: err });
      }
    },
    findById: async (id: string): Promise<ITransaction | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(transactions).where(eq(transactions.id, id)).limit(1);
        return rows[0] ? mapTransactionRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch transaction.', { cause: err });
      }
    },
    getNextReceiptNumber: async (mandalId: string, prefix = 'MD-2026'): Promise<string> => {
      try {
        await ensureSeeded();
        const rows = await pgDb
          .select({ receiptNumber: receipts.receiptNumber })
          .from(receipts)
          .where(and(eq(receipts.mandalId, mandalId), isNotNull(receipts.receiptNumber)));

        const existingNumbers = new Set(rows.map((r) => r.receiptNumber.toUpperCase()));
        let seq = rows.length + 1;
        let candidate = `${prefix}-${String(seq).padStart(4, '0')}`;
        while (existingNumbers.has(candidate.toUpperCase())) {
          seq += 1;
          candidate = `${prefix}-${String(seq).padStart(4, '0')}`;
        }
        return candidate;
      } catch (err) {
        throw new Error('Failed to allocate receipt number.', { cause: err });
      }
    },
    create: async (txData: ITransaction): Promise<ITransaction> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(transactions)
          .values({
            id: txData.id,
            mandalId: txData.mandalId,
            utsavId: txData.utsavId,
            type: txData.type,
            amount: txData.amount,
            amountInPaise: txData.amountInPaise,
            head: txData.head,
            paymentMode: txData.paymentMode,
            date: txData.date,
            donorId: txData.donorId ?? null,
            donorName: txData.donorName ?? null,
            donorMobile: txData.donorMobile ?? null,
            vendorName: txData.vendorName ?? null,
            collectorId: txData.collectorId ?? null,
            collectorName: txData.collectorName ?? null,
            receiptNumber: txData.receiptNumber ?? null,
            receiptId: txData.receiptId ?? null,
            notes: txData.notes ?? null,
            attachmentUrl: txData.attachmentUrl ?? null,
            status: txData.status,
            voidReason: txData.voidReason ?? null,
            voidBy: txData.voidBy ?? null,
            voidAt: txData.voidAt ?? null,
            createdAt: txData.createdAt,
            updatedAt: txData.updatedAt,
          })
          .returning();
        return mapTransactionRow(inserted);
      } catch (err) {
        throw new Error('Failed to create transaction.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<ITransaction>): Promise<ITransaction | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof transactions.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.status !== undefined) patch.status = updates.status;
        if (updates.voidReason !== undefined) patch.voidReason = updates.voidReason;
        if (updates.voidBy !== undefined) patch.voidBy = updates.voidBy;
        if (updates.voidAt !== undefined) patch.voidAt = updates.voidAt;
        if (updates.notes !== undefined) patch.notes = updates.notes;
        if (updates.head !== undefined) patch.head = updates.head;
        if (updates.amount !== undefined) {
          patch.amount = updates.amount;
          patch.amountInPaise = Math.round(updates.amount * 100);
        }

        const [updated] = await pgDb.update(transactions).set(patch).where(eq(transactions.id, id)).returning();
        return updated ? mapTransactionRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update transaction.', { cause: err });
      }
    },
  },

  receipts: {
    find: async (predicate?: (r: IReceipt) => boolean): Promise<IReceipt[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(receipts);
        const mapped = rows.map(mapReceiptRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch receipts.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string, utsavId?: string): Promise<IReceipt[]> => {
      try {
        await ensureSeeded();
        const whereClause = utsavId
          ? and(eq(receipts.mandalId, mandalId), eq(receipts.utsavId, utsavId))
          : eq(receipts.mandalId, mandalId);
        const rows = await pgDb.select().from(receipts).where(whereClause);
        return rows.map(mapReceiptRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal receipts.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IReceipt | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(receipts).where(eq(receipts.id, id)).limit(1);
        return rows[0] ? mapReceiptRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch receipt.', { cause: err });
      }
    },
    findByReceiptNumber: async (mandalId: string, receiptNumber: string): Promise<IReceipt | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(receipts).where(eq(receipts.mandalId, mandalId));
        const match = rows.find((r) => r.receiptNumber.toUpperCase() === receiptNumber.toUpperCase());
        return match ? mapReceiptRow(match) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch receipt by number.', { cause: err });
      }
    },
    findByTransactionId: async (txId: string): Promise<IReceipt | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(receipts).where(eq(receipts.transactionId, txId)).limit(1);
        return rows[0] ? mapReceiptRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch receipt for transaction.', { cause: err });
      }
    },
    create: async (rcpt: IReceipt): Promise<IReceipt> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(receipts)
          .values({
            id: rcpt.id,
            mandalId: rcpt.mandalId,
            utsavId: rcpt.utsavId,
            transactionId: rcpt.transactionId,
            receiptNumber: rcpt.receiptNumber,
            donorName: rcpt.donorName,
            donorMobile: rcpt.donorMobile ?? null,
            donorEmail: rcpt.donorEmail ?? null,
            donorAddress: rcpt.donorAddress ?? null,
            donorPan: rcpt.donorPan ?? null,
            amount: rcpt.amount,
            amountInWordsEn: rcpt.amountInWordsEn,
            amountInWordsMr: rcpt.amountInWordsMr,
            amountInWordsHi: rcpt.amountInWordsHi,
            purpose: rcpt.purpose,
            paymentMode: rcpt.paymentMode,
            transactionRef: rcpt.transactionRef ?? null,
            collectorName: rcpt.collectorName,
            collectorId: rcpt.collectorId ?? null,
            date: rcpt.date,
            templateStyle: rcpt.templateStyle ?? 'classic',
            verificationCode: rcpt.verificationCode,
            qrPayload: rcpt.qrPayload ?? null,
            createdAt: rcpt.createdAt,
          })
          .returning();
        return mapReceiptRow(inserted);
      } catch (err) {
        throw new Error('Failed to create receipt.', { cause: err });
      }
    },
  },

  pendingVarganis: {
    find: async (predicate?: (p: IPendingVargani) => boolean): Promise<IPendingVargani[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(pendingVarganis);
        const mapped = rows.map(mapPendingRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch pending varganis.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string, utsavId?: string): Promise<IPendingVargani[]> => {
      try {
        await ensureSeeded();
        const whereClause = utsavId
          ? and(eq(pendingVarganis.mandalId, mandalId), eq(pendingVarganis.utsavId, utsavId))
          : eq(pendingVarganis.mandalId, mandalId);
        const rows = await pgDb.select().from(pendingVarganis).where(whereClause);
        return rows.map(mapPendingRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal pending varganis.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IPendingVargani | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(pendingVarganis).where(eq(pendingVarganis.id, id)).limit(1);
        return rows[0] ? mapPendingRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch pending vargani.', { cause: err });
      }
    },
    create: async (item: IPendingVargani): Promise<IPendingVargani> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(pendingVarganis)
          .values({
            id: item.id,
            mandalId: item.mandalId,
            utsavId: item.utsavId,
            personName: item.personName,
            mobile: item.mobile,
            expectedAmount: item.expectedAmount,
            dueDate: item.dueDate ?? null,
            collectorId: item.collectorId ?? null,
            collectorName: item.collectorName ?? null,
            notes: item.notes ?? null,
            status: item.status,
            convertedTransactionId: item.convertedTransactionId ?? null,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          })
          .returning();
        return mapPendingRow(inserted);
      } catch (err) {
        throw new Error('Failed to create pending vargani.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IPendingVargani>): Promise<IPendingVargani | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof pendingVarganis.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.personName !== undefined) patch.personName = updates.personName;
        if (updates.mobile !== undefined) patch.mobile = updates.mobile;
        if (updates.expectedAmount !== undefined) patch.expectedAmount = Number(updates.expectedAmount);
        if (updates.dueDate !== undefined) patch.dueDate = updates.dueDate;
        if (updates.notes !== undefined) patch.notes = updates.notes;
        if (updates.status !== undefined) patch.status = updates.status;
        if (updates.convertedTransactionId !== undefined) patch.convertedTransactionId = updates.convertedTransactionId;

        const [updated] = await pgDb.update(pendingVarganis).set(patch).where(eq(pendingVarganis.id, id)).returning();
        return updated ? mapPendingRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update pending vargani.', { cause: err });
      }
    },
    delete: async (id: string): Promise<boolean> => {
      try {
        await ensureSeeded();
        const deleted = await pgDb.delete(pendingVarganis).where(eq(pendingVarganis.id, id)).returning({ id: pendingVarganis.id });
        return deleted.length > 0;
      } catch (err) {
        throw new Error('Failed to delete pending vargani.', { cause: err });
      }
    },
  },

  members: {
    find: async (predicate?: (m: IMember) => boolean): Promise<IMember[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(members);
        const mapped = rows.map(mapMemberRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch members.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IMember[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(members).where(eq(members.mandalId, mandalId));
        return rows.map(mapMemberRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal members.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IMember | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(members).where(eq(members.id, id)).limit(1);
        return rows[0] ? mapMemberRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch member.', { cause: err });
      }
    },
    create: async (member: IMember): Promise<IMember> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(members)
          .values({
            id: member.id,
            mandalId: member.mandalId,
            userId: member.userId ?? null,
            name: member.name,
            mobile: member.mobile,
            email: member.email ?? null,
            role: member.role,
            designation: member.designation ?? null,
            status: member.status,
            joinedDate: member.joinedDate,
            lastActivity: member.lastActivity ?? null,
            invitedBy: member.invitedBy ?? null,
            createdAt: member.createdAt,
            updatedAt: member.updatedAt,
          })
          .returning();
        return mapMemberRow(inserted);
      } catch (err) {
        throw new Error('Failed to create member.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IMember> & { isActive?: boolean; phone?: string }): Promise<IMember | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof members.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.name !== undefined) patch.name = updates.name;
        if (updates.mobile !== undefined) patch.mobile = updates.mobile;
        if (updates.phone !== undefined) patch.mobile = updates.phone;
        if (updates.email !== undefined) patch.email = updates.email;
        if (updates.role !== undefined) patch.role = updates.role;
        if (updates.designation !== undefined) patch.designation = updates.designation;
        if (updates.status !== undefined) patch.status = updates.status;
        if (updates.isActive !== undefined) patch.status = updates.isActive ? MemberStatus.ACTIVE : MemberStatus.INACTIVE;
        if (updates.lastActivity !== undefined) patch.lastActivity = updates.lastActivity;

        const [updated] = await pgDb.update(members).set(patch).where(eq(members.id, id)).returning();
        return updated ? mapMemberRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update member.', { cause: err });
      }
    },
    delete: async (id: string): Promise<boolean> => {
      try {
        await ensureSeeded();
        const deleted = await pgDb.delete(members).where(eq(members.id, id)).returning({ id: members.id });
        return deleted.length > 0;
      } catch (err) {
        throw new Error('Failed to delete member.', { cause: err });
      }
    },
  },

  documents: {
    find: async (predicate?: (d: IDocument) => boolean): Promise<IDocument[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(documents);
        const mapped = rows.map(mapDocumentRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch documents.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IDocument[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(documents).where(eq(documents.mandalId, mandalId));
        return rows.map(mapDocumentRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal documents.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IDocument | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(documents).where(eq(documents.id, id)).limit(1);
        return rows[0] ? mapDocumentRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch document.', { cause: err });
      }
    },
    create: async (doc: IDocument): Promise<IDocument> => {
      try {
        await ensureSeeded();
        const now = new Date().toISOString();
        const [inserted] = await pgDb
          .insert(documents)
          .values({
            id: doc.id,
            mandalId: doc.mandalId,
            title: doc.title,
            category: doc.category,
            fileUrl: doc.fileUrl,
            fileSize: doc.fileSize ?? null,
            fileType: doc.fileType ?? null,
            tags: doc.tags ?? null,
            notes: doc.notes ?? null,
            uploadedBy: doc.uploadedBy ?? null,
            uploadedByName: doc.uploadedByName ?? null,
            uploadedAt: doc.uploadedAt || doc.createdAt || now,
            createdAt: doc.createdAt || doc.uploadedAt || now,
          })
          .returning();
        return mapDocumentRow(inserted);
      } catch (err) {
        throw new Error('Failed to create document.', { cause: err });
      }
    },
    delete: async (id: string): Promise<boolean> => {
      try {
        await ensureSeeded();
        const deleted = await pgDb.delete(documents).where(eq(documents.id, id)).returning({ id: documents.id });
        return deleted.length > 0;
      } catch (err) {
        throw new Error('Failed to delete document.', { cause: err });
      }
    },
  },

  memberInvites: {
    find: async (predicate?: (inv: IMemberInvite) => boolean): Promise<IMemberInvite[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(memberInvites).orderBy(desc(memberInvites.createdAt));
        const mapped = rows.map(mapInviteRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch invitations.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IMemberInvite[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb
          .select()
          .from(memberInvites)
          .where(eq(memberInvites.mandalId, mandalId))
          .orderBy(desc(memberInvites.createdAt));
        return rows.map(mapInviteRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal invitations.', { cause: err });
      }
    },
    findByCode: async (code: string): Promise<IMemberInvite | undefined> => {
      try {
        await ensureSeeded();
        const target = code.trim().toUpperCase();
        const rows = await pgDb.select().from(memberInvites).where(eq(memberInvites.isRevoked, false));
        const match = rows.find((inv) => inv.code.trim().toUpperCase() === target);
        return match ? mapInviteRow(match) : undefined;
      } catch (err) {
        throw new Error('Failed to look up invitation code.', { cause: err });
      }
    },
    create: async (invite: IMemberInvite): Promise<IMemberInvite> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(memberInvites)
          .values({
            id: invite.id,
            mandalId: invite.mandalId,
            code: invite.code,
            role: invite.role,
            designation: invite.designation ?? null,
            createdBy: invite.createdBy,
            createdByName: invite.createdByName,
            expiresAt: invite.expiresAt,
            maxUses: invite.maxUses,
            usedCount: invite.usedCount,
            isRevoked: invite.isRevoked,
            createdAt: invite.createdAt,
          })
          .returning();
        return mapInviteRow(inserted);
      } catch (err) {
        throw new Error('Failed to create invitation.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IMemberInvite>): Promise<IMemberInvite | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof memberInvites.$inferInsert> = {};
        if (updates.usedCount !== undefined) patch.usedCount = updates.usedCount;
        if (updates.isRevoked !== undefined) patch.isRevoked = updates.isRevoked;
        if (updates.role !== undefined) patch.role = updates.role;
        if (updates.designation !== undefined) patch.designation = updates.designation;

        const [updated] = await pgDb.update(memberInvites).set(patch).where(eq(memberInvites.id, id)).returning();
        return updated ? mapInviteRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update invitation.', { cause: err });
      }
    },
    revoke: async (id: string): Promise<boolean> => {
      try {
        await ensureSeeded();
        const [updated] = await pgDb
          .update(memberInvites)
          .set({ isRevoked: true })
          .where(eq(memberInvites.id, id))
          .returning();
        return Boolean(updated);
      } catch (err) {
        throw new Error('Failed to revoke invitation.', { cause: err });
      }
    },
  },

  paymentOrders: {
    find: async (predicate?: (o: IPaymentOrder) => boolean): Promise<IPaymentOrder[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(paymentOrders).orderBy(desc(paymentOrders.createdAt));
        const mapped = rows.map(mapPaymentOrderRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch payment orders.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IPaymentOrder[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb
          .select()
          .from(paymentOrders)
          .where(eq(paymentOrders.mandalId, mandalId))
          .orderBy(desc(paymentOrders.createdAt));
        return rows.map(mapPaymentOrderRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal payment orders.', { cause: err });
      }
    },
    findById: async (id: string): Promise<IPaymentOrder | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(paymentOrders).where(eq(paymentOrders.id, id)).limit(1);
        return rows[0] ? mapPaymentOrderRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch payment order.', { cause: err });
      }
    },
    findByOrderId: async (orderId: string): Promise<IPaymentOrder | undefined> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(paymentOrders).where(eq(paymentOrders.orderId, orderId)).limit(1);
        return rows[0] ? mapPaymentOrderRow(rows[0]) : undefined;
      } catch (err) {
        throw new Error('Failed to fetch Razorpay order.', { cause: err });
      }
    },
    create: async (order: IPaymentOrder): Promise<IPaymentOrder> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(paymentOrders)
          .values({
            id: order.id,
            orderId: order.orderId,
            mandalId: order.mandalId,
            userId: order.userId,
            userName: order.userName,
            userEmail: order.userEmail,
            type: order.type,
            packageId: order.packageId,
            amount: order.amount,
            amountInPaise: order.amountInPaise,
            currency: order.currency,
            status: order.status,
            razorpayPaymentId: order.razorpayPaymentId ?? null,
            razorpaySignature: order.razorpaySignature ?? null,
            creditsAdded: order.creditsAdded ?? null,
            templateUnlocked: order.templateUnlocked ?? null,
            invoiceNumber: order.invoiceNumber ?? null,
            createdAt: order.createdAt,
            updatedAt: order.updatedAt,
          })
          .returning();
        return mapPaymentOrderRow(inserted);
      } catch (err) {
        throw new Error('Failed to create payment order.', { cause: err });
      }
    },
    update: async (id: string, updates: Partial<IPaymentOrder>): Promise<IPaymentOrder | null> => {
      try {
        await ensureSeeded();
        const patch: Partial<typeof paymentOrders.$inferInsert> = {
          updatedAt: new Date().toISOString(),
        };
        if (updates.status !== undefined) patch.status = updates.status;
        if (updates.razorpayPaymentId !== undefined) patch.razorpayPaymentId = updates.razorpayPaymentId;
        if (updates.razorpaySignature !== undefined) patch.razorpaySignature = updates.razorpaySignature;

        const [updated] = await pgDb.update(paymentOrders).set(patch).where(eq(paymentOrders.id, id)).returning();
        return updated ? mapPaymentOrderRow(updated) : null;
      } catch (err) {
        throw new Error('Failed to update payment order.', { cause: err });
      }
    },
  },

  creditLedger: {
    find: async (predicate?: (l: ICreditLedgerEntry) => boolean): Promise<ICreditLedgerEntry[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(creditLedger).orderBy(desc(creditLedger.createdAt));
        const mapped = rows.map(mapLedgerRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch credit ledger.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<ICreditLedgerEntry[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb
          .select()
          .from(creditLedger)
          .where(eq(creditLedger.mandalId, mandalId))
          .orderBy(desc(creditLedger.createdAt));
        return rows.map(mapLedgerRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal credit ledger.', { cause: err });
      }
    },
    create: async (entry: ICreditLedgerEntry): Promise<ICreditLedgerEntry> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(creditLedger)
          .values({
            id: entry.id,
            mandalId: entry.mandalId,
            type: entry.type,
            amount: entry.amount,
            balanceAfter: entry.balanceAfter,
            reason: entry.reason,
            referenceId: entry.referenceId ?? null,
            userId: entry.userId ?? null,
            userName: entry.userName ?? null,
            createdAt: entry.createdAt,
          })
          .returning();
        return mapLedgerRow(inserted);
      } catch (err) {
        throw new Error('Failed to create credit ledger entry.', { cause: err });
      }
    },
  },

  auditLogs: {
    find: async (predicate?: (a: IAuditLog) => boolean): Promise<IAuditLog[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(auditLogs).orderBy(desc(auditLogs.timestamp));
        const mapped = rows.map(mapAuditRow);
        return predicate ? mapped.filter(predicate) : mapped;
      } catch (err) {
        throw new Error('Failed to fetch audit logs.', { cause: err });
      }
    },
    findByMandal: async (mandalId: string): Promise<IAuditLog[]> => {
      try {
        await ensureSeeded();
        const rows = await pgDb
          .select()
          .from(auditLogs)
          .where(eq(auditLogs.mandalId, mandalId))
          .orderBy(desc(auditLogs.timestamp));
        return rows.map(mapAuditRow);
      } catch (err) {
        throw new Error('Failed to fetch mandal audit logs.', { cause: err });
      }
    },
    create: async (log: IAuditLog): Promise<IAuditLog> => {
      try {
        await ensureSeeded();
        const [inserted] = await pgDb
          .insert(auditLogs)
          .values({
            id: log.id,
            mandalId: log.mandalId,
            userId: log.userId,
            userName: log.userName,
            userRole: log.userRole,
            action: log.action,
            entityType: log.entityType ?? log.entity ?? 'System',
            entity: log.entity ?? log.entityType ?? 'System',
            entityId: log.entityId ?? null,
            details: log.details,
            ipAddress: log.ipAddress ?? null,
            timestamp: log.timestamp,
          })
          .returning();
        return mapAuditRow(inserted);
      } catch (err) {
        throw new Error('Failed to create audit log.', { cause: err });
      }
    },
  },

  billing: {
    deductReceiptCredit: async (
      mandalId: string,
      receiptId: string,
      userName?: string
    ): Promise<{ success: boolean; remaining: number; error?: string }> => {
      try {
        await ensureSeeded();
        const now = new Date().toISOString();

        const [updated] = await pgDb
          .update(mandals)
          .set({
            receiptCredits: sql`${mandals.receiptCredits} - 1`,
            creditsUsed: sql`${mandals.creditsUsed} + 1`,
            updatedAt: now,
          })
          .where(and(eq(mandals.id, mandalId), gte(mandals.receiptCredits, 1)))
          .returning();

        if (!updated) {
          const existing = await pgDb.select().from(mandals).where(eq(mandals.id, mandalId)).limit(1);
          if (!existing[0]) {
            return { success: false, remaining: 0, error: 'Mandal not found' };
          }
          return {
            success: false,
            remaining: existing[0].receiptCredits,
            error: 'Receipt credits exhausted. Please top up receipt credits to issue more receipts.',
          };
        }

        await pgDb.insert(creditLedger).values({
          id: `led-deb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mandalId,
          type: 'DEBIT',
          amount: 1,
          balanceAfter: updated.receiptCredits,
          reason: 'Issued receipt',
          referenceId: receiptId,
          userId: null,
          userName: userName || 'Staff',
          createdAt: now,
        });

        return { success: true, remaining: updated.receiptCredits };
      } catch (err) {
        throw new Error('Failed to deduct receipt credit.', { cause: err });
      }
    },

    addCredits: async (
      mandalId: string,
      credits: number,
      reason: string,
      refId?: string,
      userName?: string,
      planId?: string
    ) => {
      try {
        await ensureSeeded();
        const now = new Date().toISOString();
        const existingRows = await pgDb.select().from(mandals).where(eq(mandals.id, mandalId)).limit(1);
        const existingRow = existingRows[0];
        if (!existingRow) return null;

        const currentPlan = normalizePlanId(existingRow.currentPlanId);
        const purchasedPlan = planId ? normalizePlanId(planId) : undefined;
        // Only upgrade tier (never silently downgrade if a higher-tier Mandal buys a smaller credit top-up)
        const effectivePlan =
          purchasedPlan && PLAN_ORDER[purchasedPlan] > PLAN_ORDER[currentPlan]
            ? purchasedPlan
            : currentPlan;

        const entitlements = getPlanEntitlements(effectivePlan);
        const currentUnlocked = (
          Array.isArray(existingRow.unlockedTemplates)
            ? existingRow.unlockedTemplates
            : ['classic']
        ) as ReceiptTemplateType[];
        const nextUnlockedTemplates = Array.from(
          new Set<ReceiptTemplateType>([...currentUnlocked, ...entitlements.unlockedTemplates])
        );

        const existingAuto = existingRow.automationConfig || {
          autoWhatsappDispatch: true,
          autoLowCreditAlert: true,
          lowCreditThreshold: 10,
          autoPledgeReminder: false,
          pledgeReminderDays: 3,
          autoBudgetAlert: false,
          budgetAlertPct: 85,
          autoDailyDigest: false,
          autoCollectorSettlement: false,
          autoCaWorkbookSync: false,
        };

        const isUpgrade = Boolean(purchasedPlan && PLAN_ORDER[purchasedPlan] > PLAN_ORDER[currentPlan]);
        const nextAutomationConfig = isUpgrade
          ? {
              ...existingAuto,
              autoPledgeReminder: existingAuto.autoPledgeReminder || entitlements.autoEnableAutomations.autoPledgeReminder,
              autoBudgetAlert: existingAuto.autoBudgetAlert || entitlements.autoEnableAutomations.autoBudgetAlert,
              autoDailyDigest: existingAuto.autoDailyDigest || entitlements.autoEnableAutomations.autoDailyDigest,
              autoCollectorSettlement:
                existingAuto.autoCollectorSettlement || entitlements.autoEnableAutomations.autoCollectorSettlement,
              autoCaWorkbookSync:
                existingAuto.autoCaWorkbookSync || entitlements.autoEnableAutomations.autoCaWorkbookSync,
            }
          : existingRow.automationConfig;

        const [updated] = await pgDb
          .update(mandals)
          .set({
            receiptCredits: sql`GREATEST(0, ${mandals.receiptCredits} + ${credits})`,
            totalCreditsPurchased:
              credits > 0 ? sql`${mandals.totalCreditsPurchased} + ${credits}` : mandals.totalCreditsPurchased,
            currentPlanId: effectivePlan,
            unlockedTemplates: nextUnlockedTemplates,
            ...(nextAutomationConfig ? { automationConfig: nextAutomationConfig } : {}),
            updatedAt: now,
          })
          .where(eq(mandals.id, mandalId))
          .returning();

        if (!updated) return null;

        await pgDb.insert(creditLedger).values({
          id: `led-cred-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mandalId,
          type: credits >= 0 ? 'CREDIT' : 'DEBIT',
          amount: Math.abs(credits),
          balanceAfter: updated.receiptCredits,
          reason,
          referenceId: refId ?? null,
          userId: null,
          userName: userName || 'System Payment',
          createdAt: now,
        });

        return mapMandalRow(updated).billing;
      } catch (err) {
        throw new Error('Failed to update receipt credits.', { cause: err });
      }
    },

    unlockTemplate: async (mandalId: string, template: ReceiptTemplateType) => {
      try {
        await ensureSeeded();
        const rows = await pgDb.select().from(mandals).where(eq(mandals.id, mandalId)).limit(1);
        const mandalRow = rows[0];
        if (!mandalRow) return null;

        const unlocked = Array.isArray(mandalRow.unlockedTemplates) ? [...mandalRow.unlockedTemplates] : ['classic'];
        if (!unlocked.includes(template)) {
          unlocked.push(template);
        }

        const [updated] = await pgDb
          .update(mandals)
          .set({
            unlockedTemplates: unlocked as ReceiptTemplateType[],
            activeTemplate: template,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(mandals.id, mandalId))
          .returning();

        return updated ? mapMandalRow(updated).billing : null;
      } catch (err) {
        throw new Error('Failed to unlock receipt template.', { cause: err });
      }
    },
  },
};

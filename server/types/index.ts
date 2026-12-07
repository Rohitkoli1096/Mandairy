export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MANDAL_ADMIN = 'MANDAL_ADMIN', // Backward compatible alias for ADMIN
  TREASURER = 'TREASURER',
  SECRETARY = 'SECRETARY',
  COLLECTOR = 'COLLECTOR',
  EVENT_MANAGER = 'EVENT_MANAGER',
  MEMBER = 'MEMBER',
  VIEWER = 'VIEWER',
}

export enum UtsavStatus {
  UPCOMING = 'UPCOMING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED',
}

export enum PaymentMode {
  CASH = 'CASH',
  UPI = 'UPI',
  BANK = 'BANK',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHEQUE = 'CHEQUE',
  OTHER = 'OTHER',
}

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export enum TransactionStatus {
  COMPLETED = 'COMPLETED',
  PENDING = 'PENDING',
  VOID = 'VOID',
  CANCELLED = 'CANCELLED',
}

export enum PendingStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  RECEIVED = 'RECEIVED',
  CANCELLED = 'CANCELLED',
}

export enum MemberStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
}

export enum DocumentCategory {
  PERMISSIONS = 'Permissions',
  PERMISSION = 'Permissions',
  BILLS = 'Bills',
  BILL = 'Bills',
  REGISTRATION = 'Registration',
  MEETING_MINUTES = 'Meeting Minutes',
  QR_CODES = 'QR Codes',
  CERTIFICATES = 'Certificates',
  MANDAL_DOCS = 'Mandal Documents',
  RECEIPTS = 'Receipts',
  OTHER = 'Other',
}

export type ReceiptTemplateType = 'classic' | 'celebration' | 'signature';

export interface IUser {
  id: string;
  fullName: string;
  name?: string;
  email: string;
  mobile: string;
  phone?: string;
  passwordHash?: string;
  role: UserRole;
  mandalId: string;
  designation?: string;
  isActive?: boolean;
  googleId?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IMandalBilling {
  receiptCredits: number;
  totalCreditsPurchased: number;
  creditsUsed: number;
  activeTemplate: ReceiptTemplateType;
  unlockedTemplates: ReceiptTemplateType[];
  currentPlanId: string;
}

export interface IMandalAutomationConfig {
  autoWhatsappDispatch: boolean;
  autoLowCreditAlert: boolean;
  lowCreditThreshold: number;
  autoPledgeReminder: boolean;
  pledgeReminderDays: number;
  autoBudgetAlert: boolean;
  budgetAlertPct: number;
  autoDailyDigest: boolean;
  autoCollectorSettlement: boolean;
  autoCaWorkbookSync: boolean;
  lastSweepAt?: string;
  lastDigestSummary?: {
    generatedAt: string;
    totalCollection: number;
    totalExpense: number;
    netBalance: number;
    pendingCount: number;
    overdueCount: number;
    receiptCredits: number;
  };
}

export interface IMandal {
  id: string;
  name: string;
  mandalCode: string;
  logo?: string;
  logoUrl?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  establishedYear: number;
  registrationNumber?: string;
  contactNumber: string;
  whatsappNumber?: string;
  email?: string;
  description?: string;
  upiId?: string;
  merchantName?: string;
  paymentNote?: string;
  receiptPrefix: string;
  receiptLanguage: 'en' | 'mr' | 'hi';
  receiptHeader?: string;
  receiptSubtitle?: string;
  receiptFooter?: string;
  authorizedSignatory?: string;
  billing: IMandalBilling;
  automationConfig?: IMandalAutomationConfig;
  createdAt: string;
  updatedAt: string;
}

export interface IUtsav {
  id: string;
  mandalId: string;
  name: string;
  description?: string;
  startDate: string;
  endDate: string;
  status: UtsavStatus;
  budget: number;
  banner?: string;
  collected?: number;
  spent?: number;
  balance?: number;
  donorCount?: number;
  receiptCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface IDonor {
  id: string;
  mandalId: string;
  fullName: string;
  mobile: string;
  email?: string;
  address?: string;
  panNumber?: string;
  notes?: string;
  totalDonation: number;
  donationCount: number;
  lastDonationDate: string;
  contactPreference?: 'WHATSAPP' | 'SMS' | 'EMAIL' | 'CALL';
  createdAt: string;
  updatedAt: string;
}

export interface ITransaction {
  id: string;
  mandalId: string;
  utsavId: string;
  type: TransactionType;
  amount: number;
  amountInPaise: number;
  head: string;
  paymentMode: PaymentMode;
  date: string;
  donorId?: string;
  donorName?: string;
  donorMobile?: string;
  vendorName?: string;
  collectorId?: string;
  collectorName?: string;
  receiptNumber?: string;
  receiptId?: string;
  notes?: string;
  attachmentUrl?: string;
  status: TransactionStatus;
  voidReason?: string;
  voidBy?: string;
  voidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IReceipt {
  id: string;
  mandalId: string;
  utsavId: string;
  transactionId: string;
  receiptNumber: string;
  donorName: string;
  donorMobile?: string;
  donorEmail?: string;
  donorAddress?: string;
  donorPan?: string;
  amount: number;
  amountInWordsEn: string;
  amountInWordsMr: string;
  amountInWordsHi: string;
  purpose: string;
  paymentMode: PaymentMode;
  transactionRef?: string;
  collectorName: string;
  collectorId?: string;
  date: string;
  templateStyle?: ReceiptTemplateType;
  verificationCode: string;
  qrPayload?: string;
  createdAt: string;
}

export interface IPendingVargani {
  id: string;
  mandalId: string;
  utsavId: string;
  personName: string;
  mobile: string;
  expectedAmount: number;
  dueDate?: string;
  collectorId?: string;
  collectorName?: string;
  notes?: string;
  status: PendingStatus;
  convertedTransactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IMember {
  id: string;
  mandalId: string;
  userId?: string;
  name: string;
  mobile: string;
  email?: string;
  role: UserRole;
  designation?: string;
  status: MemberStatus;
  joinedDate: string;
  lastActivity?: string;
  invitedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IMemberInvite {
  id: string;
  mandalId: string;
  code: string;
  role: UserRole;
  designation?: string;
  createdBy: string;
  createdByName: string;
  expiresAt: string;
  maxUses: number;
  usedCount: number;
  isRevoked: boolean;
  createdAt: string;
}

export interface IDocument {
  id: string;
  mandalId: string;
  title: string;
  category: DocumentCategory;
  fileUrl: string;
  fileSize?: number;
  fileType?: string;
  tags?: string[];
  notes?: string;
  uploadedBy?: string;
  uploadedByName?: string;
  uploadedAt: string;
  createdAt?: string;
}

export interface IAuditLog {
  id: string;
  mandalId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  entityType?: string;
  entity?: string;
  entityId?: string;
  details: any;
  ipAddress?: string;
  timestamp: string;
}

export interface IAlertItem {
  id: string;
  type: 'WARNING' | 'INFO' | 'ACTION' | 'SUCCESS';
  title: string;
  description: string;
  category: 'PENDING_VARGANI' | 'UTSAV' | 'EXPENSE' | 'BALANCE' | 'MEMBER' | 'CREDITS';
  actionLabel?: string;
  actionUrl?: string;
  createdAt: string;
}

export interface ICreditPackage {
  id: string;
  name: string;
  credits: number;
  priceInRupees: number;
  badge?: string;
  description: string;
  features: string[];
}

export interface ITemplatePackage {
  id: ReceiptTemplateType;
  name: string;
  priceInRupees: number;
  previewColor: string;
  description: string;
  features: string[];
  isDefaultFree?: boolean;
}

export interface IPaymentOrder {
  id: string;
  orderId: string; // Razorpay order id: order_xxxx
  mandalId: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: 'CREDIT_PACK' | 'TEMPLATE_UNLOCK';
  packageId: string;
  amount: number; // in rupees
  amountInPaise: number;
  currency: string;
  status: 'CREATED' | 'PAID' | 'FAILED' | 'REFUNDED';
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  creditsAdded?: number;
  templateUnlocked?: ReceiptTemplateType;
  invoiceNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ICreditLedgerEntry {
  id: string;
  mandalId: string;
  type: 'CREDIT' | 'DEBIT' | 'REFUND';
  amount: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string; // payment id or receipt id
  userId?: string;
  userName?: string;
  createdAt: string;
}

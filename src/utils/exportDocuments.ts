import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { IReceipt, IMandal, IUtsav, ReceiptTemplateType } from '../types.ts';

export type StandeeThemeId = 'obsidian' | 'celebration' | 'classic';
export type ReceiptPdfPaperSize = 'a5' | 'a4';

export function sanitizeFilename(raw: string, fallback = 'Document'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

export function buildReceiptFileBase(donorName: string, receiptNumber: string): string {
  const safeDonor = sanitizeFilename(donorName, 'Donor');
  const safeReceipt = sanitizeFilename(receiptNumber, 'Receipt');
  return `${safeDonor}_${safeReceipt}`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  _r: number
) {
  // Architectural sharp angular edges (0px corner radius)
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.closePath();
}

function triggerCanvasPngDownload(canvas: HTMLCanvasElement, filename: string) {
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface ReceiptExportParams {
  receipt: IReceipt;
  mandal: IMandal;
  utsav?: IUtsav | null;
  templateStyle: ReceiptTemplateType;
  verifyUrl: string;
  customBaseName?: string;
  pdfPaperSize?: ReceiptPdfPaperSize;
}

export async function renderReceiptToCanvas({
  receipt,
  mandal,
  utsav,
  templateStyle,
  verifyUrl,
}: ReceiptExportParams): Promise<HTMLCanvasElement> {
  const W = 1600;
  const H = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const isSig = templateStyle === 'signature';
  const isCel = templateStyle === 'celebration';

  const palette = isSig
    ? {
        bg: '#FFFFFF',
        outerBorder: '#0F172A',
        innerBorder: '#D97706',
        headerBg: '#0F172A',
        headerTitle: '#F8FAFC',
        headerSub: '#CBD5E1',
        accent: '#D97706',
        badgeBg: '#FBBF24',
        badgeText: '#0F172A',
        cardBg: '#F8FAFC',
        cardBorder: '#CBD5E1',
        amountBg: '#0F172A',
        amountText: '#FACC15',
        amountSub: '#E2E8F0',
        footerText: '#0F172A',
      }
    : isCel
    ? {
        bg: '#FFFDF7',
        outerBorder: '#D97706',
        innerBorder: '#F59E0B',
        headerBg: '#FFF7ED',
        headerTitle: '#7C2D12',
        headerSub: '#9A3412',
        accent: '#EA580C',
        badgeBg: '#EA580C',
        badgeText: '#FFFFFF',
        cardBg: '#FFFFFF',
        cardBorder: '#FDE68A',
        amountBg: '#C2410C',
        amountText: '#FFFFFF',
        amountSub: '#FFEDD5',
        footerText: '#9A3412',
      }
    : {
        bg: '#FFFFFF',
        outerBorder: '#0D0E10',
        innerBorder: '#CBD5E1',
        headerBg: '#F8FAFC',
        headerTitle: '#0D0E10',
        headerSub: '#475569',
        accent: '#10B981',
        badgeBg: '#0D0E10',
        badgeText: '#D2F801',
        cardBg: '#F8FAFC',
        cardBorder: '#E2E8F0',
        amountBg: '#0D0E10',
        amountText: '#D2F801',
        amountSub: '#CBD5E1',
        footerText: '#334155',
      };

  // Base background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Double architectural border frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 22);
  ctx.lineWidth = 6;
  ctx.strokeStyle = palette.outerBorder;
  ctx.stroke();

  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 16);
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.innerBorder;
  ctx.stroke();

  // Header band
  drawRoundedRect(ctx, 64, 64, W - 128, 214, 14);
  ctx.fillStyle = palette.headerBg;
  ctx.fill();
  if (!isSig) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.cardBorder;
    ctx.stroke();
  }

  const [logoImg, qrDataUrl] = await Promise.all([
    loadImage('/assets/aistudio/image_d8cd64fb.png'),
    QRCode.toDataURL(verifyUrl || receipt.qrPayload || receipt.verificationCode || receipt.receiptNumber, {
      width: 240,
      margin: 1,
      color: { dark: '#0D0E10', light: '#FFFFFF' },
    }),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  // Logo emblem inside header (borderless, cropped tightly for larger visual)
  drawRoundedRect(ctx, 94, 100, 134, 134, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  if (logoImg) {
    const sx = Math.round(logoImg.width * 0.14);
    const sy = Math.round(logoImg.height * 0.08);
    const sw = Math.round(logoImg.width * 0.72);
    const sh = Math.round(logoImg.height * 0.72);
    ctx.drawImage(logoImg, sx, sy, sw, sh, 98, 104, 126, 126);
  } else {
    ctx.fillStyle = '#0D0E10';
    ctx.fillRect(114, 122, 88, 88);
    ctx.fillStyle = '#D2F801';
    ctx.font = '900 48px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', 158, 182);
  }

  const textCenterX = 855;

  ctx.textAlign = 'center';
  ctx.fillStyle = isSig ? '#FBBF24' : palette.accent;
  ctx.font = '700 21px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    isSig ? 'TRUST VERIFIED CHARITABLE RECEIPT' : '॥ श्री गणेशाय नमः ॥',
    textCenterX,
    108
  );

  ctx.fillStyle = palette.headerTitle;
  ctx.font = '800 42px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(mandal.name.toUpperCase(), textCenterX, 160);

  ctx.fillStyle = palette.headerSub;
  ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  const addrLine = `${mandal.address}, ${mandal.city}, ${mandal.state}${mandal.pincode ? ` - ${mandal.pincode}` : ''}`;
  ctx.fillText(addrLine, textCenterX, 198);

  ctx.font = '600 18px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    `Reg. No: ${mandal.registrationNumber || mandal.mandalCode || 'Registered Trust'}  •  Contact: ${mandal.contactNumber || ''}`,
    textCenterX,
    230
  );

  // Official Receipt Banner Strip
  drawRoundedRect(ctx, W / 2 - 285, 256, 570, 44, 10);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();
  ctx.fillStyle = palette.badgeText;
  ctx.font = '800 19px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    `${(utsav?.name || 'Ganeshotsav').toUpperCase()} — OFFICIAL RECEIPT / देणगी पावती`,
    W / 2,
    285
  );

  // Meta bar: Receipt No & Date
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('Receipt No / पावती क्र:', 84, 352);
  ctx.fillStyle = '#0D0E10';
  ctx.font = '800 25px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(receipt.receiptNumber, 315, 352);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('Date / दिनांक:', W - 260, 352);
  ctx.fillStyle = '#0D0E10';
  ctx.font = '700 23px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    new Date(receipt.date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    W - 84,
    352
  );

  // Divider
  ctx.beginPath();
  ctx.moveTo(84, 376);
  ctx.lineTo(W - 84, 376);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Particulars Card
  drawRoundedRect(ctx, 84, 398, W - 168, 240, 14);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  const rows: [string, string, boolean][] = [
    ['Received with thanks from / श्री. / सौ.:', receipt.donorName, true],
    ['Donor Contact / संपर्क:', receipt.donorMobile || 'Not Provided', false],
    ['Purpose / देणगीचे कारण:', receipt.purpose, false],
    [
      'Payment Mode / माध्यम:',
      `${receipt.paymentMode}${receipt.transactionRef ? `  ·  Ref: ${receipt.transactionRef}` : ''}`,
      false,
    ],
  ];

  rows.forEach(([label, val, highlight], idx) => {
    const ry = 448 + idx * 52;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(label, 114, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = highlight ? '#0D0E10' : '#1E293B';
    ctx.font = highlight
      ? '800 27px system-ui, -apple-system, "Segoe UI", sans-serif'
      : '700 21px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(val, W - 114, ry);
  });

  // Amount Highlight Card + Words + Verification QR
  const amountBoxW = W - 404;
  drawRoundedRect(ctx, 84, 664, amountBoxW, 188, 16);
  ctx.fillStyle = palette.amountBg;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.amountSub;
  ctx.font = '700 18px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('AMOUNT RECEIVED / प्राप्त रक्कम', 116, 706);

  ctx.fillStyle = palette.amountText;
  ctx.font = '800 54px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(`₹${receipt.amount.toLocaleString('en-IN')}/-`, 116, 768);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(`अक्षरी: ${receipt.amountInWordsMr || ''}`, 116, 808);

  ctx.fillStyle = palette.amountSub;
  ctx.font = '500 18px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(`In Words: ${receipt.amountInWordsEn || ''}`, 116, 836);

  // Verification QR Box beside Amount Card
  const qrBoxX = 84 + amountBoxW + 24;
  drawRoundedRect(ctx, qrBoxX, 664, 212, 188, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, qrBoxX + 46, 678, 120, 120);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(receipt.verificationCode || `VER-${receipt.receiptNumber}`, qrBoxX + 106, 822);
  ctx.fillStyle = '#10B981';
  ctx.font = '700 12px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('VERIFIED ENTRY', qrBoxX + 106, 842);

  // Signatories Row
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(114, 962);
  ctx.lineTo(410, 962);
  ctx.moveTo(W - 440, 962);
  ctx.lineTo(W - 114, 962);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '600 19px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('Donor / वर्गणीदार', 262, 992);

  ctx.fillStyle = '#0D0E10';
  ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(receipt.collectorName || 'Committee Member', W - 277, 948);
  ctx.fillStyle = '#334155';
  ctx.font = '700 19px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(mandal.authorizedSignatory || 'Authorized Signatory / खजिनदार', W - 277, 992);

  // Footer with Mandairy Verification Logo
  ctx.beginPath();
  ctx.moveTo(84, 1020);
  ctx.lineTo(W - 84, 1020);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.footerText;
  ctx.font = '700 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    mandal.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥',
    94,
    1056
  );

  // Bottom-right Mandairy app logo lockup
  if (logoImg) {
    ctx.drawImage(logoImg, W - 340, 1031, 30, 30);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0D0E10';
  ctx.font = '800 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('VERIFIED BY MANDAIRY', W - 94, 1053);

  return canvas;
}

export async function downloadReceiptPng(params: ReceiptExportParams): Promise<string> {
  const canvas = await renderReceiptToCanvas(params);
  const base = params.customBaseName
    ? sanitizeFilename(params.customBaseName, 'Receipt')
    : buildReceiptFileBase(params.receipt.donorName, params.receipt.receiptNumber);
  const filename = `${base}.png`;
  triggerCanvasPngDownload(canvas, filename);
  return filename;
}

export async function downloadReceiptPdf(params: ReceiptExportParams): Promise<string> {
  const canvas = await renderReceiptToCanvas(params);
  const imgData = canvas.toDataURL('image/png', 1.0);
  const paper = params.pdfPaperSize || 'a5';

  const doc =
    paper === 'a4'
      ? new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
        })
      : new jsPDF({
          orientation: 'landscape',
          unit: 'mm',
          format: 'a5',
        });

  if (paper === 'a4') {
    // Center A5 voucher cleanly on upper half of A4 sheet with subtle trim margin
    doc.addImage(imgData, 'PNG', 12, 16, 186, 130.2);
  } else {
    doc.addImage(imgData, 'PNG', 0, 0, 210, 148);
  }

  const base = params.customBaseName
    ? sanitizeFilename(params.customBaseName, 'Receipt')
    : buildReceiptFileBase(params.receipt.donorName, params.receipt.receiptNumber);
  const filename = `${base}.pdf`;
  doc.save(filename);
  return filename;
}

interface UpiStandeeParams {
  mandal: IMandal;
  upiString: string;
  upiId: string;
  amount?: number;
  note?: string;
  theme?: StandeeThemeId;
  tagline?: string;
  showRegDetails?: boolean;
}

export async function renderUpiStandeeToCanvas({
  mandal,
  upiString,
  upiId,
  amount,
  note,
  theme = 'obsidian',
  tagline = 'OFFICIAL DIGITAL VARGANI COUNTER',
  showRegDetails = true,
}: UpiStandeeParams): Promise<HTMLCanvasElement> {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const isCel = theme === 'celebration';
  const isClassic = theme === 'classic';

  const colors = isCel
    ? {
        frameBg: '#9A3412',
        sheetBg: '#FFFDF7',
        headerBg: '#EA580C',
        accentBar: '#FBBF24',
        tagline: '#FEF3C7',
        title: '#FFFFFF',
        subtitle: '#FFEDD5',
        qrBorder: '#EA580C',
        vpaBg: '#FFF7ED',
        vpaBorder: '#FB923C',
        vpaText: '#9A3412',
      }
    : isClassic
    ? {
        frameBg: '#E2E8F0',
        sheetBg: '#FFFFFF',
        headerBg: '#F8FAFC',
        accentBar: '#10B981',
        tagline: '#047857',
        title: '#0D0E10',
        subtitle: '#475569',
        qrBorder: '#0D0E10',
        vpaBg: '#ECFDF5',
        vpaBorder: '#10B981',
        vpaText: '#065F46',
      }
    : {
        frameBg: '#0D0E10',
        sheetBg: '#FFFFFF',
        headerBg: '#0D0E10',
        accentBar: '#D2F801',
        tagline: '#D2F801',
        title: '#FFFFFF',
        subtitle: '#CBD5E1',
        qrBorder: '#0D0E10',
        vpaBg: '#ECFDF5',
        vpaBorder: '#10B981',
        vpaText: '#065F46',
      };

  const [logoImg, qrDataUrl] = await Promise.all([
    loadImage('/assets/aistudio/image_d8cd64fb.png'),
    QRCode.toDataURL(upiString, {
      width: 640,
      margin: 2,
      color: { dark: '#0D0E10', light: '#FFFFFF' },
    }),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  // Outer card frame
  ctx.fillStyle = colors.frameBg;
  ctx.fillRect(0, 0, W, H);

  // Inner white sheet
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 34);
  ctx.fillStyle = colors.sheetBg;
  ctx.fill();

  // Top header band
  drawRoundedRect(ctx, 42, 42, W - 84, 300, 34);
  ctx.fillStyle = colors.headerBg;
  ctx.fill();
  ctx.fillRect(42, 260, W - 84, 82);

  // Accent bar
  ctx.fillStyle = colors.accentBar;
  ctx.fillRect(42, 336, W - 84, 10);

  if (logoImg) {
    drawRoundedRect(ctx, W / 2 - 56, 68, 112, 112, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    const sx = Math.round(logoImg.width * 0.14);
    const sy = Math.round(logoImg.height * 0.08);
    const sw = Math.round(logoImg.width * 0.72);
    const sh = Math.round(logoImg.height * 0.72);
    ctx.drawImage(logoImg, sx, sy, sw, sh, W / 2 - 50, 74, 100, 100);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = colors.tagline;
  ctx.font = '800 22px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(tagline.toUpperCase(), W / 2, 214);

  ctx.fillStyle = colors.title;
  ctx.font = '800 42px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(mandal.name.toUpperCase(), W / 2, 272);

  if (showRegDetails) {
    ctx.fillStyle = colors.subtitle;
    ctx.font = '600 21px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(
      `${mandal.city || 'Maharashtra'}  •  Reg. No: ${mandal.registrationNumber || mandal.mandalCode}`,
      W / 2,
      314
    );
  }

  // Amount badge
  drawRoundedRect(ctx, 220, 400, W - 440, 88, 18);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.fillStyle = '#0D0E10';
  ctx.font = '800 34px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    amount && amount > 0 ? `Contribution: ₹${amount.toLocaleString('en-IN')}` : 'Scan & Pay Any Shagun Amount',
    W / 2,
    456
  );

  // Framed QR Box
  drawRoundedRect(ctx, 260, 530, 680, 680, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = colors.qrBorder;
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, 300, 570, 600, 600);
  }

  // UPI ID Pill
  drawRoundedRect(ctx, 210, 1255, W - 420, 74, 16);
  ctx.fillStyle = colors.vpaBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.vpaBorder;
  ctx.stroke();

  ctx.fillStyle = colors.vpaText;
  ctx.font = '800 27px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`UPI ID: ${upiId}`, W / 2, 1301);

  if (note) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(`Purpose: ${note}`, W / 2, 1372);
  }

  ctx.fillStyle = '#0D0E10';
  ctx.font = '800 24px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('GPay  •  PhonePe  •  Paytm  •  BHIM  •  All UPI Apps Accepted', W / 2, 1435);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 19px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    mandal.receiptFooter || '॥ गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या ॥',
    W / 2,
    1495
  );

  return canvas;
}

export async function downloadUpiStandeePng(params: UpiStandeeParams): Promise<string> {
  const canvas = await renderUpiStandeeToCanvas(params);
  const amtSuffix = params.amount && params.amount > 0 ? `_Rs${params.amount}` : '';
  const filename = `${sanitizeFilename(params.mandal.name, 'Mandal')}_UPI_QR_Standee${amtSuffix}.png`;
  triggerCanvasPngDownload(canvas, filename);
  return filename;
}

export async function downloadUpiStandeePdf(params: UpiStandeeParams): Promise<string> {
  const canvas = await renderUpiStandeeToCanvas(params);
  const imgData = canvas.toDataURL('image/png', 1.0);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  doc.addImage(imgData, 'PNG', 10, 10, 190, 253);
  const amtSuffix = params.amount && params.amount > 0 ? `_Rs${params.amount}` : '';
  const filename = `${sanitizeFilename(params.mandal.name, 'Mandal')}_UPI_QR_Standee${amtSuffix}.pdf`;
  doc.save(filename);
  return filename;
}

export interface AllMandalDataBundle {
  exportedAt: string;
  mandal: IMandal;
  summary: {
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
    pendingVarganiTotal: number;
    receiptsCount: number;
    transactionsCount: number;
    donorsCount: number;
    pendingCount: number;
    utsavsCount: number;
    membersCount: number;
    documentsCount: number;
    auditLogsCount: number;
  };
  utsavs: any[];
  receipts: any[];
  transactions: any[];
  donors: any[];
  pendingVarganis: any[];
  members: any[];
  documents: any[];
  creditLedger: any[];
  paymentOrders: any[];
  auditLogs: any[];
}

function escapeXml(raw: unknown): string {
  let str = raw === null || raw === undefined ? '' : String(raw);
  // Prevent CSV/Excel formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface StyledSheetOptions {
  columnWidths?: number[];
  currencyColumns?: number[];
  totalsRow?: unknown[];
  subtitle?: string;
}

const EXCEL_WORKBOOK_STYLES = `  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0D0E10"/>
    </Style>
    <Style ss:ID="TitleBanner">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="13" ss:Bold="1" ss:Color="#0D0E10"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#10B981"/>
      </Borders>
    </Style>
    <Style ss:ID="Header">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#D2F801"/>
      <Interior ss:Color="#0D0E10" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#10B981"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#27272A"/>
      </Borders>
    </Style>
    <Style ss:ID="RowOdd">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0D0E10"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F1F5F9"/>
      </Borders>
    </Style>
    <Style ss:ID="RowEven">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0D0E10"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F1F5F9"/>
      </Borders>
    </Style>
    <Style ss:ID="CurrencyOdd">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#065F46"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <NumberFormat ss:Format="&#8377;#,##0"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F1F5F9"/>
      </Borders>
    </Style>
    <Style ss:ID="CurrencyEven">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#065F46"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <NumberFormat ss:Format="&#8377;#,##0"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F1F5F9"/>
      </Borders>
    </Style>
    <Style ss:ID="Totals">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0D0E10"/>
      <Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#10B981"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0D0E10"/>
      </Borders>
    </Style>
    <Style ss:ID="TotalsCurrency">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#065F46"/>
      <Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/>
      <NumberFormat ss:Format="&#8377;#,##0"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#10B981"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0D0E10"/>
      </Borders>
    </Style>
  </Styles>`;

function inferColumnWidths(headers: string[], rows: unknown[][], customWidths?: number[]): number[] {
  return headers.map((h, colIdx) => {
    if (customWidths && customWidths[colIdx]) return customWidths[colIdx];
    let maxLen = h.length + 4;
    for (let r = 0; r < Math.min(rows.length, 40); r++) {
      const cellLen = String(rows[r]?.[colIdx] ?? '').length;
      if (cellLen > maxLen) maxLen = cellLen;
    }
    return Math.min(280, Math.max(84, maxLen * 7.2));
  });
}

function buildWorksheetXml(
  name: string,
  headers: string[],
  rows: unknown[][],
  options: StyledSheetOptions = {}
): string {
  const safeSheetName = name.replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || 'Sheet';
  const currencySet = new Set(options.currencyColumns || []);
  const widths = inferColumnWidths(headers, rows, options.columnWidths);

  const columnsXml = widths
    .map((w) => `      <Column ss:AutoFitWidth="0" ss:Width="${Math.round(w)}"/>`)
    .join('\n');

  const subtitleRowXml = options.subtitle
    ? `      <Row ss:Height="24"><Cell ss:StyleID="TitleBanner" ss:MergeAcross="${Math.max(
        0,
        headers.length - 1
      )}"><Data ss:Type="String">${escapeXml(options.subtitle)}</Data></Cell></Row>\n`
    : '';

  const headerCells = headers
    .map(
      (h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`
    )
    .join('');

  const bodyRows =
    rows.length > 0
      ? rows
          .map((row, rowIdx) => {
            const isEven = rowIdx % 2 === 1;
            const cells = row
              .map((val, colIdx) => {
                const isCurrency = currencySet.has(colIdx);
                const styleId = isCurrency
                  ? isEven
                    ? 'CurrencyEven'
                    : 'CurrencyOdd'
                  : isEven
                  ? 'RowEven'
                  : 'RowOdd';
                if (typeof val === 'number' && Number.isFinite(val)) {
                  return `<Cell ss:StyleID="${styleId}"><Data ss:Type="Number">${val}</Data></Cell>`;
                }
                return `<Cell ss:StyleID="${styleId}"><Data ss:Type="String">${escapeXml(val)}</Data></Cell>`;
              })
              .join('');
            return `      <Row ss:Height="20">${cells}</Row>`;
          })
          .join('\n')
      : `      <Row ss:Height="20"><Cell ss:StyleID="RowOdd"><Data ss:Type="String">No records found</Data></Cell></Row>`;

  const totalsRowXml = options.totalsRow
    ? `\n      <Row ss:Height="22">${options.totalsRow
        .map((val, colIdx) => {
          const isCurrency = currencySet.has(colIdx);
          const styleId = isCurrency ? 'TotalsCurrency' : 'Totals';
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<Cell ss:StyleID="${styleId}"><Data ss:Type="Number">${val}</Data></Cell>`;
          }
          return `<Cell ss:StyleID="${styleId}"><Data ss:Type="String">${escapeXml(val)}</Data></Cell>`;
        })
        .join('')}</Row>`
    : '';

  const freezeRowIndex = options.subtitle ? 2 : 1;

  return `  <Worksheet ss:Name="${escapeXml(safeSheetName)}">
    <Table>
${columnsXml}
${subtitleRowXml}      <Row ss:Height="24">${headerCells}</Row>
${bodyRows}${totalsRowXml}
    </Table>
    <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
      <Selected/>
      <FreezePanes/>
      <FrozenNoSplit/>
      <SplitHorizontal>${freezeRowIndex}</SplitHorizontal>
      <TopRowBottomPane>${freezeRowIndex}</TopRowBottomPane>
      <ActivePane>2</ActivePane>
    </WorksheetOptions>
  </Worksheet>`;
}

function triggerWorkbookDownload(sheets: string[], filename: string): string {
  const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
${EXCEL_WORKBOOK_STYLES}
${sheets.join('\n')}
</Workbook>`;

  const safeName = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return safeName;
}

export function downloadStyledExcelSheet(
  filenameBase: string,
  sheetName: string,
  headers: string[],
  rows: unknown[][],
  options: StyledSheetOptions = {}
): string {
  const sheetXml = buildWorksheetXml(sheetName, headers, rows, options);
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `${sanitizeFilename(filenameBase, 'Mandairy_Export')}_${dateTag}.xls`;
  return triggerWorkbookDownload([sheetXml], filename);
}

export function downloadCsvSheet(
  filenameBase: string,
  headers: string[],
  rows: unknown[][]
): string {
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `${sanitizeFilename(filenameBase, 'Mandairy_Export')}_${dateTag}.csv`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return filename;
}

export function downloadStyledWorkbook(
  filenameBase: string,
  sheets: Array<{
    name: string;
    headers: string[];
    rows: unknown[][];
    options?: StyledSheetOptions;
  }>
): string {
  const xmlSheets = sheets.map((s) =>
    buildWorksheetXml(s.name, s.headers, s.rows, s.options || {})
  );
  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `${sanitizeFilename(filenameBase, 'Mandairy_Report')}_${dateTag}.xls`;
  return triggerWorkbookDownload(xmlSheets, filename);
}

export function downloadAllMandalDataWorkbook(bundle: AllMandalDataBundle): string {
  const m = bundle.mandal;
  const s = bundle.summary;

  const receiptsTotal = (bundle.receipts || []).reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const donorsTotal = (bundle.donors || []).reduce((acc, d) => acc + Number(d.totalDonation || 0), 0);
  const pendingTotal = (bundle.pendingVarganis || []).reduce(
    (acc, p) => acc + Number(p.expectedAmount || 0),
    0
  );

  const sheets: string[] = [
    buildWorksheetXml(
      'Summary',
      ['Field', 'Value'],
      [
        ['Mandal Name', m?.name || ''],
        ['Mandal Code', m?.mandalCode || ''],
        ['City / State', `${m?.city || ''}, ${m?.state || ''}`],
        ['Address', m?.address || ''],
        ['Registration No', m?.registrationNumber || ''],
        ['Contact Number', m?.contactNumber || ''],
        ['Active Plan', m?.billing?.currentPlanId || 'FREE'],
        ['Remaining Receipt Credits', m?.billing?.receiptCredits ?? 0],
        ['Credits Used', m?.billing?.creditsUsed ?? 0],
        ['Total Credits Purchased', m?.billing?.totalCreditsPurchased ?? 0],
        ['Active Template', m?.billing?.activeTemplate || 'classic'],
        ['Unlocked Templates', (m?.billing?.unlockedTemplates || ['classic']).join(', ')],
        ['Total Income (INR)', s?.totalIncome ?? 0],
        ['Total Expense (INR)', s?.totalExpense ?? 0],
        ['Net Balance (INR)', s?.netBalance ?? 0],
        ['Pending Vargani Total (INR)', s?.pendingVarganiTotal ?? 0],
        ['Receipts Count', s?.receiptsCount ?? bundle.receipts.length],
        ['Transactions Count', s?.transactionsCount ?? bundle.transactions.length],
        ['Donors Count', s?.donorsCount ?? bundle.donors.length],
        ['Utsavs Count', s?.utsavsCount ?? bundle.utsavs.length],
        ['Committee Members Count', s?.membersCount ?? bundle.members.length],
        ['Exported Timestamp', bundle.exportedAt || new Date().toISOString()],
      ],
      {
        subtitle: `${m?.name || 'Mandal'} — Complete Mandairy Financial & Operational Archive`,
        columnWidths: [190, 260],
      }
    ),
    buildWorksheetXml(
      'Receipts',
      [
        'Receipt No',
        'Date',
        'Donor Name',
        'Mobile',
        'Amount (INR)',
        'Purpose',
        'Payment Mode',
        'Transaction Ref',
        'Collector',
        'Template Style',
        'Verification Code',
        'Amount In Words (EN)',
        'Amount In Words (MR)',
      ],
      (bundle.receipts || []).map((r) => [
        r.receiptNumber,
        r.date,
        r.donorName,
        r.donorMobile || '',
        Number(r.amount || 0),
        r.purpose || '',
        r.paymentMode || '',
        r.transactionRef || '',
        r.collectorName || '',
        r.templateStyle || 'classic',
        r.verificationCode || '',
        r.amountInWordsEn || '',
        r.amountInWordsMr || '',
      ]),
      {
        subtitle: `${m?.name || 'Mandal'} — Verified Receipts Ledger`,
        currencyColumns: [4],
        totalsRow: ['TOTAL', '', `${(bundle.receipts || []).length} Receipts`, '', receiptsTotal, '', '', '', '', '', '', '', ''],
      }
    ),
    buildWorksheetXml(
      'Transactions',
      [
        'ID',
        'Date',
        'Type',
        'Status',
        'Head / Purpose',
        'Amount (INR)',
        'Payment Mode',
        'Donor / Vendor',
        'Mobile',
        'Collector',
        'Receipt No',
        'Notes',
      ],
      (bundle.transactions || []).map((t) => [
        t.id,
        t.date,
        t.type,
        t.status,
        t.head || '',
        Number(t.amount || 0),
        t.paymentMode || '',
        t.donorName || t.vendorName || '',
        t.donorMobile || '',
        t.collectorName || '',
        t.receiptNumber || '',
        t.notes || '',
      ]),
      {
        subtitle: `${m?.name || 'Mandal'} — Income & Expense Transactions`,
        currencyColumns: [5],
      }
    ),
    buildWorksheetXml(
      'Donors',
      ['Full Name', 'Mobile', 'Email', 'Address', 'Total Donation (INR)', 'Count', 'Last Donation'],
      (bundle.donors || []).map((d) => [
        d.fullName,
        d.mobile,
        d.email || '',
        d.address || '',
        Number(d.totalDonation || 0),
        Number(d.donationCount || 0),
        d.lastDonationDate || '',
      ]),
      {
        subtitle: `${m?.name || 'Mandal'} — Donors & Patrons CRM`,
        currencyColumns: [4],
        totalsRow: ['TOTAL', '', '', `${(bundle.donors || []).length} Patrons`, donorsTotal, '', ''],
      }
    ),
    buildWorksheetXml(
      'Pending_Pledges',
      ['Person Name', 'Mobile', 'Expected Amount (INR)', 'Status', 'Due Date', 'Collector', 'Notes'],
      (bundle.pendingVarganis || []).map((p) => [
        p.personName,
        p.mobile,
        Number(p.expectedAmount || 0),
        p.status,
        p.dueDate || '',
        p.collectorName || '',
        p.notes || '',
      ]),
      {
        subtitle: `${m?.name || 'Mandal'} — Pending Vargani Pledges`,
        currencyColumns: [2],
        totalsRow: ['TOTAL EXPECTED', '', pendingTotal, '', '', '', ''],
      }
    ),
    buildWorksheetXml(
      'Utsavs',
      ['Utsav Name', 'Status', 'Start Date', 'End Date', 'Budget (INR)', 'Description'],
      (bundle.utsavs || []).map((u) => [
        u.name,
        u.status,
        u.startDate,
        u.endDate,
        Number(u.budget || 0),
        u.description || '',
      ]),
      { currencyColumns: [4] }
    ),
    buildWorksheetXml(
      'Members',
      ['Name', 'Role', 'Designation', 'Mobile', 'Email', 'Status', 'Joined Date'],
      (bundle.members || []).map((mem) => [
        mem.name,
        mem.role,
        mem.designation || '',
        mem.mobile || '',
        mem.email || '',
        mem.status || '',
        mem.joinedDate || '',
      ])
    ),
    buildWorksheetXml(
      'Credit_Ledger',
      ['Date', 'Type', 'Credits', 'Balance After', 'Reason', 'Reference ID', 'Actor'],
      (bundle.creditLedger || []).map((l) => [
        l.createdAt,
        l.type,
        Number(l.amount || 0),
        Number(l.balanceAfter || 0),
        l.reason || '',
        l.referenceId || '',
        l.userName || '',
      ])
    ),
    buildWorksheetXml(
      'Payment_Orders',
      ['Date', 'Order ID', 'Type', 'Package', 'Amount (INR)', 'Status', 'Invoice No', 'Payment ID'],
      (bundle.paymentOrders || []).map((o) => [
        o.createdAt,
        o.orderId,
        o.type,
        o.packageId,
        Number(o.amount || 0),
        o.status,
        o.invoiceNumber || '',
        o.razorpayPaymentId || '',
      ]),
      { currencyColumns: [4] }
    ),
    buildWorksheetXml(
      'Documents',
      ['Title', 'Category', 'File Type', 'File Size', 'Uploaded By', 'Uploaded At', 'Notes'],
      (bundle.documents || []).map((doc) => [
        doc.title,
        doc.category,
        doc.fileType || '',
        doc.fileSize || '',
        doc.uploadedByName || '',
        doc.uploadedAt || doc.createdAt || '',
        doc.notes || '',
      ])
    ),
    buildWorksheetXml(
      'Audit_Logs',
      ['Timestamp', 'User', 'Role', 'Action', 'Entity', 'Details'],
      (bundle.auditLogs || []).map((a) => [
        a.timestamp,
        a.userName,
        a.userRole,
        a.action,
        a.entityType || a.entity || '',
        a.details || '',
      ])
    ),
  ];

  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `${sanitizeFilename(m?.name || 'Mandal', 'Mandal')}_All_Data_${dateTag}.xls`;
  return triggerWorkbookDownload(sheets, filename);
}

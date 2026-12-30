import { GState, jsPDF } from 'jspdf';
import type * as HarfBuzzNS from 'harfbuzzjs';
import { Order, StoreSettings } from '../types';

const FONT_FAMILY = 'SolaimanLipi';
const FONT_VFS_NAME = 'SolaimanLipi.ttf';
const FONT_URL = '/fonts/SolaimanLipi.ttf';
const LOGO_HIGH_RES_URL = '/pwa-512x512.png';
const LOGO_FALLBACK_URL = '/pwa-192x192.png';

// A4 Portrait (mm)
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 12.2;
const CONTENT_W = PAGE_W - MARGIN * 2;
const PT_TO_MM = 25.4 / 72;

interface FontEngineResources {
  hb: typeof HarfBuzzNS;
  ttfBase64: string;
  blob: HarfBuzzNS.Blob;
  face: HarfBuzzNS.Face;
  font: HarfBuzzNS.Font;
  upem: number;
}

let fontResourcesPromise: Promise<FontEngineResources> | null = null;
let cachedLogoPromise: Promise<Uint8Array | null> | null = null;

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode(...slice));
  }
  return btoa(parts.join(''));
}

async function getFontEngineResources(): Promise<FontEngineResources> {
  if (!fontResourcesPromise) {
    fontResourcesPromise = (async () => {
      const [hb, response] = await Promise.all([
        import('harfbuzzjs'),
        fetch(FONT_URL),
      ]);

      if (!response.ok) {
        throw new Error(`ফন্ট ফাইল লোড করা যায়নি (${response.status})`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const ttfBytes = new Uint8Array(arrayBuffer);
      const ttfBase64 = uint8ToBase64(ttfBytes);

      const blob = new hb.Blob(ttfBytes);
      const face = new hb.Face(blob, 0);
      const font = new hb.Font(face);
      const upem = face.upem || 2048;

      return { hb, ttfBase64, blob, face, font, upem };
    })().catch((err) => {
      fontResourcesPromise = null;
      throw err;
    });
  }
  return fontResourcesPromise;
}

function isPngSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  );
}

async function fetchPngBytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    return isPngSignature(bytes) ? bytes : null;
  } catch {
    return null;
  }
}

async function getLogoPngBytes(): Promise<Uint8Array | null> {
  if (!cachedLogoPromise) {
    cachedLogoPromise = (async () => {
      const highRes = await fetchPngBytes(LOGO_HIGH_RES_URL);
      if (highRes) return highRes;
      return fetchPngBytes(LOGO_FALLBACK_URL);
    })();
  }
  return cachedLogoPromise;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

function splitGraphemes(word: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('bn', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(word), (s) => s.segment);
  }
  return Array.from(word);
}

interface JsPdfPostProcessPayload {
  text: unknown;
  options?: { __hbHex?: string };
  mutex: { isHex?: boolean };
}

interface JsPdfFontMetadataInternal {
  glyIdsUsed: number[];
  toUnicode: Record<number, number>;
  widthOfGlyph: (gid: number) => number;
  Unicode: {
    widths: (number | number[])[];
  };
}

class VectorShapedPdfWriter {
  public readonly doc: jsPDF;
  private readonly hb: typeof HarfBuzzNS;
  private readonly hbFont: HarfBuzzNS.Font;
  private readonly upem: number;
  private readonly buffer: HarfBuzzNS.Buffer;
  private readonly fontMeta: JsPdfFontMetadataInternal;
  private readonly usedGlyphSet = new Set<number>([0]);
  private readonly widthRegisteredSet = new Set<number>();

  constructor(resources: FontEngineResources) {
    this.hb = resources.hb;
    this.hbFont = resources.font;
    this.upem = resources.upem;
    this.buffer = new this.hb.Buffer();

    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    this.doc.addFileToVFS(FONT_VFS_NAME, resources.ttfBase64);
    this.doc.addFont(FONT_VFS_NAME, FONT_FAMILY, 'normal');
    this.doc.setFont(FONT_FAMILY, 'normal');

    const fontEntry = this.doc.getFont() as unknown as {
      metadata: JsPdfFontMetadataInternal;
    };
    this.fontMeta = fontEntry.metadata;

    // Seed existing glyph IDs if any
    for (const gid of this.fontMeta.glyIdsUsed) {
      this.usedGlyphSet.add(gid);
    }

    // Intercept jsPDF postProcessText after utf8EscapeFunction to emit pre-shaped OpenType GIDs
    this.doc.internal.events.subscribe(
      'postProcessText',
      (payload: JsPdfPostProcessPayload) => {
        const hex = payload?.options?.__hbHex;
        if (typeof hex === 'string' && hex.length > 0) {
          payload.text = [hex];
          payload.mutex.isHex = true;
        }
      }
    );
  }

  private shapeRaw(text: string) {
    this.buffer.clearContents();
    this.buffer.addText(text);
    this.buffer.guessSegmentProperties();
    this.hb.shape(this.hbFont, this.buffer);
    return this.buffer.getGlyphInfosAndPositions();
  }

  private registerGlyph(gid: number, codePoint: number) {
    if (!this.usedGlyphSet.has(gid)) {
      this.usedGlyphSet.add(gid);
      this.fontMeta.glyIdsUsed.push(gid);
    }
    if (!this.widthRegisteredSet.has(gid)) {
      this.widthRegisteredSet.add(gid);
      if (this.fontMeta.Unicode.widths.indexOf(gid) === -1) {
        this.fontMeta.Unicode.widths.push(gid);
        this.fontMeta.Unicode.widths.push([
          parseInt(String(this.fontMeta.widthOfGlyph(gid)), 10) || 0,
        ]);
      }
    }
    if (
      this.fontMeta.toUnicode[gid] === undefined &&
      codePoint > 0 &&
      codePoint <= 0xffff
    ) {
      this.fontMeta.toUnicode[gid] = codePoint;
    }
  }

  public measureWidthMm(text: string, fontSizePt: number): number {
    if (!text) return 0;
    const glyphs = this.shapeRaw(text);
    let totalAdvance = 0;
    for (const g of glyphs) {
      totalAdvance += g.xAdvance ?? 0;
    }
    return (totalAdvance / this.upem) * (fontSizePt * PT_TO_MM);
  }

  public wrapLines(
    text: string,
    fontSizePt: number,
    maxWidthMm: number
  ): string[] {
    if (!text) return ['-'];
    const paragraphs = text.split(/\r?\n/);
    const allLines: string[] = [];

    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        allLines.push('');
        continue;
      }

      let currentLine = '';
      for (const word of words) {
        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (this.measureWidthMm(candidate, fontSizePt) <= maxWidthMm) {
          currentLine = candidate;
        } else {
          if (currentLine) {
            allLines.push(currentLine);
            currentLine = '';
          }
          if (this.measureWidthMm(word, fontSizePt) > maxWidthMm) {
            let chunk = '';
            for (const grapheme of splitGraphemes(word)) {
              const nextChunk = chunk + grapheme;
              if (this.measureWidthMm(nextChunk, fontSizePt) <= maxWidthMm) {
                chunk = nextChunk;
              } else {
                if (chunk) allLines.push(chunk);
                chunk = grapheme;
              }
            }
            currentLine = chunk;
          } else {
            currentLine = word;
          }
        }
      }

      if (currentLine) {
        allLines.push(currentLine);
      }
    }

    return allLines.length > 0 ? allLines : ['-'];
  }

  public drawText(
    text: string,
    xMm: number,
    yBaselineMm: number,
    options: {
      sizePt: number;
      color: string;
      bold?: boolean;
      align?: 'left' | 'center' | 'right';
    }
  ): void {
    if (!text) return;

    const glyphs = this.shapeRaw(text);
    if (glyphs.length === 0) return;

    const ptMm = options.sizePt * PT_TO_MM;
    let totalAdvUnits = 0;
    let hasPositionOffsets = false;

    for (const g of glyphs) {
      totalAdvUnits += g.xAdvance ?? 0;
      if ((g.xOffset ?? 0) !== 0 || (g.yOffset ?? 0) !== 0) {
        hasPositionOffsets = true;
      }
    }

    const totalWidthMm = (totalAdvUnits / this.upem) * ptMm;
    let startX = xMm;
    if (options.align === 'center') {
      startX = xMm - totalWidthMm / 2;
    } else if (options.align === 'right') {
      startX = xMm - totalWidthMm;
    }

    const [r, g, b] = hexToRgb(options.color);
    this.doc.setFont(FONT_FAMILY, 'normal');
    this.doc.setFontSize(options.sizePt);
    this.doc.setTextColor(r, g, b);

    const renderingMode = options.bold ? 'fillThenStroke' : 'fill';
    if (options.bold) {
      this.doc.setDrawColor(r, g, b);
      // Vector faux-bold stroke tuned to preserve delicate Bangla counters & vowel signs
      const strokeRatio = options.sizePt >= 13 ? 0.028 : 0.022;
      this.doc.setLineWidth(ptMm * strokeRatio);
    }

    if (!hasPositionOffsets) {
      let hex = '';
      for (const glyph of glyphs) {
        const gid = glyph.codepoint;
        const cp = text.charCodeAt(glyph.cluster) || 0;
        this.registerGlyph(gid, cp);
        hex += gid.toString(16).padStart(4, '0');
      }

      this.doc.text([' '], startX, yBaselineMm, {
        align: 'left',
        renderingMode,
        __hbHex: hex,
      } as Record<string, unknown>);
    } else {
      let cursorX = startX;
      for (const glyph of glyphs) {
        const gid = glyph.codepoint;
        const cp = text.charCodeAt(glyph.cluster) || 0;
        this.registerGlyph(gid, cp);
        const gidHex = gid.toString(16).padStart(4, '0');
        const gx = cursorX + ((glyph.xOffset ?? 0) / this.upem) * ptMm;
        const gy = yBaselineMm - ((glyph.yOffset ?? 0) / this.upem) * ptMm;

        this.doc.text([' '], gx, gy, {
          align: 'left',
          renderingMode,
          __hbHex: gidHex,
        } as Record<string, unknown>);

        cursorX += ((glyph.xAdvance ?? 0) / this.upem) * ptMm;
      }
    }

    if (options.bold) {
      this.doc.setLineWidth(0.2);
    }
  }

  public fillRoundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fillHex: string,
    strokeHex?: string,
    lineWidthMm = 0.3
  ): void {
    const [fr, fg, fb] = hexToRgb(fillHex);
    this.doc.setFillColor(fr, fg, fb);
    const radius = Math.min(r, w / 2, h / 2);

    if (strokeHex) {
      const [sr, sg, sb] = hexToRgb(strokeHex);
      this.doc.setDrawColor(sr, sg, sb);
      this.doc.setLineWidth(lineWidthMm);
      this.doc.roundedRect(x, y, w, h, radius, radius, 'FD');
    } else {
      this.doc.roundedRect(x, y, w, h, radius, radius, 'F');
    }
  }

  public fillRect(x: number, y: number, w: number, h: number, fillHex: string): void {
    const [r, g, b] = hexToRgb(fillHex);
    this.doc.setFillColor(r, g, b);
    this.doc.rect(x, y, w, h, 'F');
  }

  public drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeHex: string,
    lineWidthMm = 0.25
  ): void {
    const [r, g, b] = hexToRgb(strokeHex);
    this.doc.setDrawColor(r, g, b);
    this.doc.setLineWidth(lineWidthMm);
    this.doc.line(x1, y1, x2, y2);
  }
}

function getBanglaStatusLabel(status: Order['status']): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'Completed':
      return {
        label: 'সম্পন্ন (Completed)',
        bg: '#dcfce7',
        text: '#166534',
        border: '#86efac',
      };
    case 'Shipped':
      return {
        label: 'ডেলিভারিতে (Shipped)',
        bg: '#dbeafe',
        text: '#1e40af',
        border: '#93c5fd',
      };
    case 'Processing':
      return {
        label: 'প্রক্রিয়াধীন (Processing)',
        bg: '#fef3c7',
        text: '#92400e',
        border: '#fcd34d',
      };
    case 'Cancelled':
      return {
        label: 'বাতিল (Cancelled)',
        bg: '#fee2e2',
        text: '#991b1b',
        border: '#fca5a5',
      };
    case 'Pending':
    default:
      return {
        label: 'অপেক্ষমাণ (Pending)',
        bg: '#ede9fe',
        text: '#5b21b6',
        border: '#c4b5fd',
      };
  }
}

function getCategoryLabelBn(categoryType: string): string {
  switch (categoryType) {
    case 'physical':
      return 'সাধারণ ও লাইফস্টাইল পণ্য';
    case 'digital':
      return 'ডিজিটাল সাবস্ক্রিপশন';
    case 'art':
      return 'ছবি ও টাইপোগ্রাফি আর্ট';
    case 'smm':
      return 'SMM প্যানেল সার্ভিস';
    case 'recharge':
      return 'মোবাইল রিচার্জ';
    default:
      return categoryType;
  }
}

function getPaymentMethodBn(method: Order['paymentMethod']): string {
  switch (method) {
    case 'Cash on Delivery':
      return 'ক্যাশ অন ডেলিভারি (Cash on Delivery)';
    case 'bKash':
      return 'বিকাশ (bKash)';
    case 'Nagad':
      return 'নগদ (Nagad)';
    case 'Rocket':
      return 'রকেট (Rocket)';
    case 'Bank Transfer':
      return 'ব্যাংক ট্রান্সফার (Bank Transfer)';
    default:
      return method;
  }
}

function drawVectorHeaderGradient(doc: jsPDF, w: number, h: number): void {
  const c0 = hexToRgb('#120c2b');
  const cMid = hexToRgb('#27175c');
  const cEnd = hexToRgb('#3b1d82');
  const bands = 84;
  const bandW = w / bands;

  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const [r, g, b] =
      t <= 0.6
        ? lerpColor(c0, cMid, t / 0.6)
        : lerpColor(cMid, cEnd, (t - 0.6) / 0.4);
    doc.setFillColor(r, g, b);
    const x = i * bandW;
    const drawW = i === bands - 1 ? w - x : bandW + 0.15;
    doc.rect(x, 0, drawW, h, 'F');
  }
}

function drawFooter(writer: VectorShapedPdfWriter, settings?: StoreSettings): void {
  const footerY = PAGE_H - 21.2;
  writer.drawLine(MARGIN, footerY, PAGE_W - MARGIN, footerY, '#e2e8f0', 0.34);

  writer.drawText('ZENORA-এর সঙ্গে থাকার জন্য আন্তরিক ধন্যবাদ!', PAGE_W / 2, footerY + 6.8, {
    sizePt: 10.6,
    color: '#4c1d95',
    bold: true,
    align: 'center',
  });

  writer.drawText(
    `সাপোর্ট হেল্পলাইন: ${settings?.supportPhone || '+880 1799-882244'}  |  ফন্ট: বাংলা সোলাইমানলিপি (SolaimanLipi)  |  অফিশিয়াল ইনভয়েস কপি`,
    PAGE_W / 2,
    footerY + 12.6,
    {
      sizePt: 8.2,
      color: '#64748b',
      align: 'center',
    }
  );
}

export async function generateOrderInvoicePdf(
  order: Order,
  settings?: StoreSettings
): Promise<void> {
  const [resources, logoBytes] = await Promise.all([
    getFontEngineResources(),
    getLogoPngBytes(),
  ]);

  const writer = new VectorShapedPdfWriter(resources);
  const { doc } = writer;

  // Clean crisp A4 paper background
  writer.fillRect(0, 0, PAGE_W, PAGE_H, '#ffffff');

  // Top Header Band (Vector Gradient + Amber Border)
  const topHeaderH = 37.26;
  drawVectorHeaderGradient(doc, PAGE_W, topHeaderH);
  writer.fillRect(0, topHeaderH, PAGE_W, 1.05, '#f59e0b');

  // High-resolution Brand Logo clipped cleanly with vector rounded-rect
  const logoSize = 16.25;
  const logoX = MARGIN;
  const logoY = 10.16;
  if (logoBytes) {
    doc.saveGraphicsState();
    doc.roundedRect(logoX, logoY, logoSize, logoSize, 3.7, 3.7, null);
    doc.clip();
    doc.discardPath();
    doc.addImage(logoBytes, 'PNG', logoX, logoY, logoSize, logoSize, 'explore-logo', 'FAST');
    doc.restoreGraphicsState();

    doc.saveGraphicsState();
    doc.setGState(new GState({ opacity: 0.24 }));
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.35);
    doc.roundedRect(logoX, logoY, logoSize, logoSize, 3.7, 3.7, 'S');
    doc.restoreGraphicsState();
  }

  // Brand Title & Bangla Tagline
  const titleX = logoBytes ? logoX + logoSize + 4.06 : MARGIN;
  writer.drawText('ZENORA', titleX, 17.3, {
    sizePt: 21.1,
    color: '#ffffff',
    bold: true,
    align: 'left',
  });
  writer.drawText('প্রিমিয়াম লাইফস্টাইল, ফ্যাশন ও আর্ট স্টোর', titleX, 23.4, {
    sizePt: 9.6,
    color: '#ddd6fe',
    align: 'left',
  });

  // Right Side Header — Document Title & Order ID
  writer.drawText('অফিশিয়াল অর্ডার ইনভয়েস', PAGE_W - MARGIN, 14.6, {
    sizePt: 11.5,
    color: '#fbbf24',
    bold: true,
    align: 'right',
  });
  writer.drawText(`অর্ডার আইডি: #${order.id}`, PAGE_W - MARGIN, 21.3, {
    sizePt: 13.4,
    color: '#ffffff',
    bold: true,
    align: 'right',
  });
  writer.drawText(`অর্ডারের তারিখ: ${order.orderDate}`, PAGE_W - MARGIN, 27.1, {
    sizePt: 9.1,
    color: '#e2e8f0',
    align: 'right',
  });

  // Status & Category Meta Strip
  let cursorY = topHeaderH + 7.1;
  const statusInfo = getBanglaStatusLabel(order.status);

  writer.fillRoundedRect(MARGIN, cursorY, CONTENT_W, 12.5, 2.7, '#f8f7ff', '#e0e7ff', 0.34);

  writer.drawText(`ক্যাটাগরি: ${getCategoryLabelBn(order.categoryType)}`, MARGIN + 4.1, cursorY + 7.6, {
    sizePt: 9.6,
    color: '#475569',
    bold: true,
    align: 'left',
  });

  // Status Badge Pill
  const badgeFontPt = 9.1;
  const statusTextW = writer.measureWidthMm(statusInfo.label, badgeFontPt);
  const badgeW = statusTextW + 6.5;
  const badgeH = 7.1;
  const badgeX = PAGE_W - MARGIN - badgeW - 3.4;
  const badgeY = cursorY + 2.7;

  writer.fillRoundedRect(
    badgeX,
    badgeY,
    badgeW,
    badgeH,
    1.7,
    statusInfo.bg,
    statusInfo.border,
    0.26
  );
  writer.drawText(statusInfo.label, badgeX + badgeW / 2, badgeY + 4.75, {
    sizePt: badgeFontPt,
    color: statusInfo.text,
    bold: true,
    align: 'center',
  });

  // Two Side-by-Side Detail Cards (Customer Details & Payment Details)
  cursorY += 17.6;
  const colGap = 4.74;
  const colW = (CONTENT_W - colGap) / 2;
  const cardTextPt = 9.6;
  const cardLineH = 4.74;
  const labelW = 29.6;
  const maxValW = colW - 35.6;

  const addressText = order.deliveryAddress
    ? `${order.deliveryAddress}${
        order.deliveryArea
          ? ` (${order.deliveryArea === 'Inside Dhaka' ? 'ঢাকা সিটির ভেতরে' : 'ঢাকা সিটির বাইরে'})`
          : ''
      }`
    : '';

  const customerRows: { label: string; value: string }[] = [
    { label: 'গ্রাহকের নাম:', value: order.customerName || '-' },
    { label: 'মোবাইল নম্বর:', value: order.mobileNumber || '-' },
  ];
  if (order.gmailAddress) {
    customerRows.push({ label: 'সাবস্ক্রিপশন জিমেইল:', value: order.gmailAddress });
  }
  if (order.deliveryEmail) {
    customerRows.push({ label: 'ডেলিভারি ইমেইল:', value: order.deliveryEmail });
  }
  if (addressText) {
    customerRows.push({ label: 'ডেলিভারি ঠিকানা:', value: addressText });
  }

  const paymentRows: { label: string; value: string; bold?: boolean; color?: string }[] = [
    { label: 'পেমেন্ট পদ্ধতি:', value: getPaymentMethodBn(order.paymentMethod) },
    {
      label: 'ট্রানজেকশন আইডি:',
      value: order.transactionId || 'প্রযোজ্য নয় (ক্যাশ অন ডেলিভারি)',
      bold: Boolean(order.transactionId),
      color: order.transactionId ? '#6d28d9' : '#475569',
    },
    { label: 'অর্ডারের তারিখ:', value: order.orderDate },
    {
      label: 'সাপোর্ট যোগাযোগ:',
      value: settings?.supportPhone || '+880 1799-882244',
    },
  ];

  const calcCardHeight = (rows: { label: string; value: string }[]) => {
    let h = 12.9;
    for (const r of rows) {
      const lines = writer.wrapLines(r.value, cardTextPt, maxValW);
      h += Math.max(1, lines.length) * cardLineH + 2.0;
    }
    return h + 3.4;
  };

  const cardH = Math.max(calcCardHeight(customerRows), calcCardHeight(paymentRows), 37.3);

  const drawKeyValueRows = (
    cardX: number,
    startY: number,
    rows: { label: string; value: string; bold?: boolean; color?: string }[]
  ) => {
    let y = startY;
    for (const r of rows) {
      writer.drawText(r.label, cardX + 4.1, y, {
        sizePt: cardTextPt,
        color: '#475569',
        bold: true,
        align: 'left',
      });
      const lines = writer.wrapLines(r.value, cardTextPt, maxValW);
      lines.forEach((line, idx) => {
        writer.drawText(line, cardX + 4.1 + labelW, y + idx * cardLineH, {
          sizePt: cardTextPt,
          color: r.color || '#0f172a',
          bold: Boolean(r.bold),
          align: 'left',
        });
      });
      y += Math.max(1, lines.length) * cardLineH + 2.0;
    }
  };

  // Left Card (Customer Info)
  writer.fillRoundedRect(MARGIN, cursorY, colW, cardH, 2.7, '#fafaff', '#e0e7ff', 0.34);
  writer.drawText('গ্রাহকের ও ডেলিভারি তথ্য', MARGIN + 4.1, cursorY + 6.4, {
    sizePt: 10.6,
    color: '#4c1d95',
    bold: true,
    align: 'left',
  });
  writer.drawLine(MARGIN + 4.1, cursorY + 8.8, MARGIN + colW - 4.1, cursorY + 8.8, '#e0e7ff', 0.25);
  drawKeyValueRows(MARGIN, cursorY + 14.2, customerRows);

  // Right Card (Payment Info)
  const rightX = MARGIN + colW + colGap;
  writer.fillRoundedRect(rightX, cursorY, colW, cardH, 2.7, '#fafaff', '#e0e7ff', 0.34);
  writer.drawText('পেমেন্ট ও লেনদেনের তথ্য', rightX + 4.1, cursorY + 6.4, {
    sizePt: 10.6,
    color: '#4c1d95',
    bold: true,
    align: 'left',
  });
  writer.drawLine(rightX + 4.1, cursorY + 8.8, rightX + colW - 4.1, cursorY + 8.8, '#e0e7ff', 0.25);
  drawKeyValueRows(rightX, cursorY + 14.2, paymentRows);

  // Product & Order Specification Table
  cursorY += cardH + 5.8;
  writer.drawText('অর্ডারকৃত পণ্যের বিস্তারিত বিবরণ', MARGIN, cursorY, {
    sizePt: 11.5,
    color: '#1e1b4b',
    bold: true,
    align: 'left',
  });

  cursorY += 3.4;

  const specRows: { title: string; detail: string }[] = [
    { title: 'পণ্যের নাম', detail: order.productTitle },
    { title: 'পণ্যের ক্যাটাগরি', detail: getCategoryLabelBn(order.categoryType) },
  ];

  if (order.subscriptionPlan) {
    specRows.push({ title: 'সাবস্ক্রিপশন প্ল্যান', detail: order.subscriptionPlan });
  }
  if (order.accountType) {
    specRows.push({ title: 'অ্যাকাউন্টের ধরন', detail: order.accountType });
  }
  if (order.size || order.color) {
    specRows.push({
      title: 'সাইজ ও কালার',
      detail: [order.size ? `সাইজ: ${order.size}` : '', order.color ? `কালার: ${order.color}` : '']
        .filter(Boolean)
        .join('  |  '),
    });
  }
  if (order.quantity) {
    specRows.push({ title: 'অর্ডার পরিমাণ', detail: `${order.quantity} টি` });
  }
  if (order.printFormat) {
    specRows.push({ title: 'প্রিন্ট ফরম্যাট', detail: order.printFormat });
  }
  if (order.frameSize || order.frameColor) {
    specRows.push({
      title: 'ফ্রেম বিবরণ',
      detail: [order.frameSize || '', order.frameColor || ''].filter(Boolean).join(' · '),
    });
  }
  if (order.customTypographyText) {
    specRows.push({ title: 'কাস্টম উক্তি / বার্তা', detail: `"${order.customTypographyText}"` });
  }
  if (order.customFields && order.customFields.length > 0) {
    const printedStandardKeys = new Set([
      'subscriptionPlan',
      'accountType',
      'size',
      'color',
      'quantity',
      'printFormat',
      'frameSize',
      'frameColor',
      'customTypographyText',
      'deliveryAddress',
      'deliveryEmail',
      'gmailAddress',
    ]);
    for (const cf of order.customFields) {
      if (!printedStandardKeys.has(cf.key) && cf.value) {
        specRows.push({ title: cf.label, detail: cf.value });
      }
    }
  }
  if (order.additionalNote) {
    specRows.push({ title: 'গ্রাহকের অতিরিক্ত নোট', detail: order.additionalNote });
  }

  const tableHeaderH = 8.47;
  const col1W = 52.5;
  const col2W = CONTENT_W - col1W;

  const drawTableHeader = (yPos: number) => {
    writer.fillRoundedRect(MARGIN, yPos, CONTENT_W, tableHeaderH, 2.0, '#ede9fe');
    writer.drawText('বিবরণের ক্ষেত্র', MARGIN + 4.1, yPos + 5.6, {
      sizePt: 9.6,
      color: '#4c1d95',
      bold: true,
      align: 'left',
    });
    writer.drawText('প্রদত্ত তথ্য / স্পেসিফিকেশন', MARGIN + col1W + 2.7, yPos + 5.6, {
      sizePt: 9.6,
      color: '#4c1d95',
      bold: true,
      align: 'left',
    });
    return yPos + tableHeaderH + 0.7;
  };

  cursorY = drawTableHeader(cursorY);

  const footerReserve = 24.5;
  specRows.forEach((row, idx) => {
    const wrapped = writer.wrapLines(row.detail, 9.6, col2W - 6.1);
    const rowH = Math.max(8.47, wrapped.length * 4.74 + 3.73);

    if (cursorY + rowH > PAGE_H - footerReserve) {
      drawFooter(writer, settings);
      doc.addPage('a4', 'portrait');
      writer.fillRect(0, 0, PAGE_W, PAGE_H, '#ffffff');
      cursorY = drawTableHeader(MARGIN);
    }

    writer.fillRect(MARGIN, cursorY, CONTENT_W, rowH, idx % 2 === 0 ? '#ffffff' : '#fafaff');
    writer.drawLine(MARGIN, cursorY + rowH, MARGIN + CONTENT_W, cursorY + rowH, '#e2e8f0', 0.17);

    writer.drawText(row.title, MARGIN + 4.1, cursorY + 5.4, {
      sizePt: 9.6,
      color: '#334155',
      bold: true,
      align: 'left',
    });

    wrapped.forEach((line, lineIdx) => {
      writer.drawText(line, MARGIN + col1W + 2.7, cursorY + 5.4 + lineIdx * 4.74, {
        sizePt: 9.6,
        color: '#0f172a',
        bold: idx === 0,
        align: 'left',
      });
    });

    cursorY += rowH;
  });

  // Pricing Summary & Verification Note
  cursorY += 5.75;
  const deliveryFee = order.priceBreakdown?.deliveryFee ?? order.deliveryFee ?? 0;
  const serviceCharge = order.priceBreakdown?.serviceCharge ?? 0;
  const discountAmount = order.priceBreakdown?.discountAmount ?? 0;
  const productSubtotal =
    order.priceBreakdown?.subtotal ?? Math.max(0, order.totalAmount - deliveryFee);

  const summaryLines: { label: string; amount: string; color?: string }[] = [
    { label: 'পণ্যের মূল্য:', amount: `৳${productSubtotal.toLocaleString()}` },
  ];
  if (serviceCharge > 0) {
    summaryLines.push({
      label: 'সার্ভিস চার্জ:',
      amount: `+৳${serviceCharge.toLocaleString()}`,
    });
  }
  if (discountAmount > 0) {
    summaryLines.push({
      label: order.priceBreakdown?.couponCode
        ? `ছাড় (${order.priceBreakdown.couponCode}):`
        : 'ডিসকাউন্ট ছাড়:',
      amount: `-৳${discountAmount.toLocaleString()}`,
      color: '#15803d',
    });
  }
  if (deliveryFee > 0) {
    summaryLines.push({
      label: 'ডেলিভারি চার্জ:',
      amount: `+৳${deliveryFee.toLocaleString()}`,
    });
  }

  const summaryW = 84.7;
  const summaryX = PAGE_W - MARGIN - summaryW;
  const summaryH = Math.max(24.05, 7.8 + summaryLines.length * 6.1 + 12.87);

  if (cursorY + summaryH > PAGE_H - footerReserve) {
    drawFooter(writer, settings);
    doc.addPage('a4', 'portrait');
    writer.fillRect(0, 0, PAGE_W, PAGE_H, '#ffffff');
    cursorY = MARGIN + 4;
  }

  writer.fillRoundedRect(summaryX, cursorY, summaryW, summaryH, 2.7, '#f8f7ff', '#c4b5fd', 0.34);

  let sumY = cursorY + 6.77;
  summaryLines.forEach((sLine) => {
    writer.drawText(sLine.label, summaryX + 4.1, sumY, {
      sizePt: 10.1,
      color: sLine.color || '#475569',
      align: 'left',
    });
    writer.drawText(sLine.amount, summaryX + summaryW - 4.1, sumY, {
      sizePt: 10.1,
      color: sLine.color || '#0f172a',
      align: 'right',
    });
    sumY += 6.1;
  });

  // Highlighted Grand Total Strip inside Summary Card
  const totalStripY = cursorY + summaryH - 10.84;
  writer.fillRoundedRect(summaryX + 2.0, totalStripY, summaryW - 4.0, 8.8, 2.0, '#4c1d95');

  writer.drawText('সর্বমোট মূল্য:', summaryX + 4.74, totalStripY + 5.75, {
    sizePt: 11.0,
    color: '#ffffff',
    bold: true,
    align: 'left',
  });
  writer.drawText(
    `৳${order.totalAmount.toLocaleString()}`,
    summaryX + summaryW - 4.74,
    totalStripY + 5.9,
    {
      sizePt: 12.5,
      color: '#fbbf24',
      bold: true,
      align: 'right',
    }
  );

  // Sincere Appreciation & Verification Note Box on Left of Summary
  const noteBoxW = CONTENT_W - summaryW - 4.74;
  writer.fillRoundedRect(MARGIN, cursorY, noteBoxW, summaryH, 2.7, '#fffbeb', '#fde68a', 0.25);

  writer.drawText('অর্ডার যাচাই ও নির্দেশনা', MARGIN + 3.7, cursorY + 6.4, {
    sizePt: 9.6,
    color: '#92400e',
    bold: true,
    align: 'left',
  });

  const verificationLines = writer.wrapLines(
    'অর্ডারের তথ্য যাচাই সম্পন্ন হলে আমাদের টিমের পক্ষ থেকে SMS অথবা ফোন কলের মাধ্যমে যোগাযোগ করা হবে।',
    8.6,
    noteBoxW - 7.4
  );
  verificationLines.forEach((line, idx) => {
    writer.drawText(line, MARGIN + 3.7, cursorY + 12.2 + idx * 4.4, {
      sizePt: 8.6,
      color: '#78350f',
      align: 'left',
    });
  });

  // Official Bottom Footer
  drawFooter(writer, settings);

  doc.save(`ZENORA-Order-${order.id}.pdf`);
}

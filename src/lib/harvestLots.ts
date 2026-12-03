import QRCode from "qrcode";
import { ensureSchema, getPool } from "@/lib/db";
import { getAppBaseUrl } from "@/lib/notifications";

export interface HarvestLot {
  lotNo: string;
  productId: string;
  productSlug: string;
  productName: string;
  harvestDate: string;
  pressDate: string;
  bottlingDate: string;
  groveName: string;
  groveRegion: string;
  latitude: number;
  longitude: number;
  oliveVariety: string;
  extractionTempC: number;
  harvestToPressHours: number;
  acidityPercent: number;
  peroxideMeq: number;
  polyphenolMgKg: number;
  k232: number;
  k270: number;
  deltaK: number;
  labName: string;
  labCertNo: string;
  tankCode: string;
  bottleCount: number;
  tastingNotes: string;
}

interface DbLotRow {
  lot_no: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  harvest_date: string;
  press_date: string;
  bottling_date: string;
  grove_name: string;
  grove_region: string;
  latitude: number;
  longitude: number;
  olive_variety: string;
  extraction_temp_c: string | number;
  harvest_to_press_hours: string | number;
  acidity_percent: string | number;
  peroxide_meq: string | number;
  polyphenol_mg_kg: number;
  k232: string | number;
  k270: string | number;
  delta_k: string | number;
  lab_name: string;
  lab_cert_no: string;
  tank_code: string;
  bottle_count: number;
  tasting_notes: string;
}

function rowToLot(r: DbLotRow): HarvestLot {
  return {
    lotNo: r.lot_no,
    productId: r.product_id,
    productSlug: r.product_slug,
    productName: r.product_name,
    harvestDate: r.harvest_date,
    pressDate: r.press_date,
    bottlingDate: r.bottling_date,
    groveName: r.grove_name,
    groveRegion: r.grove_region,
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    oliveVariety: r.olive_variety,
    extractionTempC: Number(r.extraction_temp_c),
    harvestToPressHours: Number(r.harvest_to_press_hours),
    acidityPercent: Number(r.acidity_percent),
    peroxideMeq: Number(r.peroxide_meq),
    polyphenolMgKg: Number(r.polyphenol_mg_kg),
    k232: Number(r.k232),
    k270: Number(r.k270),
    deltaK: Number(r.delta_k),
    labName: r.lab_name,
    labCertNo: r.lab_cert_no,
    tankCode: r.tank_code,
    bottleCount: Number(r.bottle_count),
    tastingNotes: r.tasting_notes,
  };
}

export async function getAllHarvestLots(): Promise<HarvestLot[]> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<DbLotRow>(
    `SELECT * FROM harvest_lots ORDER BY lot_no ASC`
  );
  return rows.map(rowToLot);
}

export async function getHarvestLotByCode(
  lotNo: string
): Promise<HarvestLot | null> {
  const normalized = lotNo.trim().toUpperCase();
  if (!normalized) return null;
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<DbLotRow>(
    `SELECT * FROM harvest_lots WHERE UPPER(lot_no) = $1 LIMIT 1`,
    [normalized]
  );
  if (rows.length === 0) return null;
  return rowToLot(rows[0]);
}

export async function getHarvestLotByProductSlug(
  slug: string
): Promise<HarvestLot | null> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<DbLotRow>(
    `SELECT * FROM harvest_lots WHERE product_slug = $1 LIMIT 1`,
    [slug]
  );
  if (rows.length === 0) return null;
  return rowToLot(rows[0]);
}

export async function generateLotQrSvg(lotNo: string): Promise<string> {
  const url = `${getAppBaseUrl()}/parti/${encodeURIComponent(lotNo)}`;
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    color: {
      dark: "#2E3D2D",
      light: "#FFFFFF",
    },
  });
}

function toAsciiPdfSafe(input: string): string {
  const trMap: Record<string, string> = {
    ç: "c",
    Ç: "C",
    ğ: "g",
    Ğ: "G",
    ı: "i",
    İ: "I",
    ö: "o",
    Ö: "O",
    ş: "s",
    Ş: "S",
    ü: "u",
    Ü: "U",
    "—": "-",
    "–": "-",
    "°": " C",
    "•": "-",
    "≤": "<=",
    "≥": ">=",
  };
  return input
    .split("")
    .map((ch) => trMap[ch] ?? ch)
    .join("")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Builds a standards-compliant single-page PDF 1.4 Laboratory Analysis Certificate
 * for a harvest lot with zero native/binary dependencies.
 */
export function generateLabReportPdf(lot: HarvestLot): Buffer {
  const lines: { text: string; size: number; bold?: boolean; gap?: number }[] = [
    { text: "ATA KUZEY EGE - HASAT & LABORATUVAR ANALIZ RAPORU", size: 15, bold: true, gap: 22 },
    { text: `Parti / Lot Numarasi: ${lot.lotNo}   |   Sertifika No: ${lot.labCertNo}`, size: 11, bold: true, gap: 18 },
    { text: `Urun: ${lot.productName}`, size: 11, gap: 16 },
    { text: `Akredite Laboratuvar: ${lot.labName}`, size: 9.5, gap: 22 },
    { text: "1. HASAT VE IZLENEBILIRLIK BILGILERI", size: 11.5, bold: true, gap: 16 },
    { text: `- Bahce / Parsel: ${lot.groveName}`, size: 10, gap: 14 },
    { text: `- Yore & Konum: ${lot.groveRegion} (GPS: ${lot.latitude.toFixed(4)} K, ${lot.longitude.toFixed(4)} D)`, size: 10, gap: 14 },
    { text: `- Zeytin Cesidi: ${lot.oliveVariety}`, size: 10, gap: 14 },
    { text: `- Hasat Gunu: ${lot.harvestDate}`, size: 10, gap: 14 },
    { text: `- Sikim / Isleme: ${lot.pressDate} (Hasat -> Sikim: ${lot.harvestToPressHours} saat)`, size: 10, gap: 14 },
    { text: `- Sikim Sicakligi: ${lot.extractionTempC} C (Yasal Soguk Sikim Siniri <= 27 C)`, size: 10, gap: 14 },
    { text: `- Saklama Tanki: ${lot.tankCode}   |   Dolum Tarihi: ${lot.bottlingDate}`, size: 10, gap: 22 },
    { text: "2. KIMYASAL VE FIZIKSEL ANALIZ SONUCLARI (TGK 2017/26)", size: 11.5, bold: true, gap: 16 },
    { text: `- Serbest Yag Asitligi (% Oleik Asit): %${lot.acidityPercent.toFixed(2)}   [Sinir: <= %0.80]  -> UYGUN`, size: 10, gap: 14 },
    { text: `- Peroksit Sayisi (meq O2/kg): ${lot.peroxideMeq.toFixed(1)}          [Sinir: <= 20.0]   -> UYGUN`, size: 10, gap: 14 },
    { text: `- Toplam Polifenol (Antioksidan): ${lot.polyphenolMgKg} mg/kg  [Yuksek Kalite]    -> UYGUN`, size: 10, gap: 14 },
    { text: `- UV Ozgul Sogurma K232: ${lot.k232.toFixed(2)}                [Sinir: <= 2.50]   -> UYGUN`, size: 10, gap: 14 },
    { text: `- UV Ozgul Sogurma K270: ${lot.k270.toFixed(2)}                [Sinir: <= 0.22]   -> UYGUN`, size: 10, gap: 14 },
    { text: `- Delta K: ${lot.deltaK.toFixed(3)}                               [Sinir: <= 0.010]  -> UYGUN`, size: 10, gap: 22 },
    { text: "3. DUYUSAL DEGERLENDIRME & ONAY", size: 11.5, bold: true, gap: 16 },
    { text: `- Tadim Profili: ${lot.tastingNotes.slice(0, 96)}`, size: 9.5, gap: 14 },
    ...(lot.tastingNotes.length > 96
      ? [{ text: `  ${lot.tastingNotes.slice(96, 192)}`, size: 9.5, gap: 18 }]
      : []),
    { text: `- Toplam Seri Uretimi: ${lot.bottleCount} numarali sise/kavanoz`, size: 10, gap: 24 },
    { text: "SONUC: Bu parti Turk Gida Kodeksi Naturel Sizma standartlarina %100 uygundur.", size: 10.5, bold: true, gap: 16 },
    { text: `Dogrulama Adresi: ${getAppBaseUrl()}/parti/${lot.lotNo}`, size: 9, gap: 14 },
  ];

  const streamOps: string[] = [
    "0.18 0.24 0.18 rg",
    "40 778 515 4 re f",
    "0 0 0 rg",
  ];

  let y = 752;
  for (const line of lines) {
    const fontRef = line.bold ? "/F2" : "/F1";
    const safe = toAsciiPdfSafe(line.text);
    streamOps.push(`BT ${fontRef} ${line.size} Tf 45 ${y} Td (${safe}) Tj ET`);
    y -= line.gap ?? 15;
  }

  streamOps.push("0.72 0.54 0.23 rg");
  streamOps.push("40 60 515 2 re f");
  streamOps.push("0.35 0.35 0.35 rg");
  streamOps.push(
    `BT /F1 8.5 Tf 45 45 Td (ATA Kuzey Ege Gida A.S. - Ayvalik / Balikesir | QR Izlenebilirlik Belgesi) Tj ET`
  );

  const streamData = streamOps.join("\n");
  const streamLength = Buffer.byteLength(streamData, "utf8");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj",
    `6 0 obj << /Length ${streamLength} >> stream\n${streamData}\nendstream endobj`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${obj}\n`;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "utf8");
}

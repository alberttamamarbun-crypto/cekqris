import { crcHex } from './crc16';
import { parseTlv, isTemplateTag, type TlvField } from './tlv';

export interface QrisData {
  payloadFormat: string;
  initiation: string;
  merchantCategoryCode: string;
  currency: string;
  amount: string | null;
  countryCode: string;
  merchantName: string;
  merchantCity: string;
  crc: string;
  fields: TlvField[];
  templates: Record<string, TlvField[]>;
}

export type QrisResult =
  | { ok: true; data: QrisData }
  | { ok: false; error: string };

const INITIATION_CODES = new Set(['11', '12']);

export function parseQris(raw: string): QrisResult {
  const tlv = parseTlv(raw);
  if (!tlv.ok) {
    return tlv;
  }
  const fields = tlv.fields;

  const crcField = fields[fields.length - 1];
  if (!crcField || crcField.tag !== '63') {
    return { ok: false, error: 'Tag 63 (CRC) harus ada di akhir data' };
  }
  if (!/^[0-9A-Fa-f]{4}$/.test(crcField.value)) {
    return { ok: false, error: 'Nilai CRC harus 4 digit heksadesimal' };
  }

  const crcInput = raw.slice(0, raw.length - 8) + '6304';
  const expectedCrc = crcHex(crcInput);
  if (crcField.value.toUpperCase() !== expectedCrc) {
    return { ok: false, error: `CRC tidak cocok (seharusnya ${expectedCrc})` };
  }

  const byTag = new Map(fields.map((field) => [field.tag, field.value]));

  const payloadFormat = byTag.get('00');
  if (payloadFormat !== '01') {
    return { ok: false, error: 'Bukan QRIS: Payload Format Indicator harus "01"' };
  }

  const initiation = byTag.get('01');
  if (!initiation || !INITIATION_CODES.has(initiation)) {
    return { ok: false, error: 'Bukan QRIS: Point of Initiation Method tidak valid' };
  }

  const merchantCategoryCode = byTag.get('52');
  if (!merchantCategoryCode || !/^\d{4}$/.test(merchantCategoryCode)) {
    return { ok: false, error: 'Bukan QRIS: Merchant Category Code harus 4 digit angka' };
  }

  const currency = byTag.get('53');
  if (currency !== '360') {
    return { ok: false, error: 'Bukan QRIS: mata uang harus 360 (IDR)' };
  }

  const countryCode = byTag.get('58');
  if (countryCode !== 'ID') {
    return { ok: false, error: 'Bukan QRIS: kode negara harus ID' };
  }

  const merchantName = byTag.get('59');
  if (!merchantName || merchantName.trim().length === 0) {
    return { ok: false, error: 'Bukan QRIS: nama merchant tidak boleh kosong' };
  }

  const merchantCity = byTag.get('60');
  if (!merchantCity || merchantCity.trim().length === 0) {
    return { ok: false, error: 'Bukan QRIS: kota merchant tidak boleh kosong' };
  }

  const amount = byTag.get('54') ?? null;
  if (amount !== null && !/^\d+(\.\d{1,2})?$/.test(amount)) {
    return { ok: false, error: 'Nominal transaksi tidak valid' };
  }

  const templates: Record<string, TlvField[]> = {};
  for (const field of fields) {
    if (!isTemplateTag(field.tag)) continue;
    const nested = parseTlv(field.value);
    if (!nested.ok) {
      return { ok: false, error: `Template ${field.tag} rusak: ${nested.error}` };
    }
    templates[field.tag] = nested.fields;
  }

  return {
    ok: true,
    data: {
      payloadFormat,
      initiation,
      merchantCategoryCode,
      currency,
      amount,
      countryCode,
      merchantName,
      merchantCity,
      crc: crcField.value.toUpperCase(),
      fields,
      templates,
    },
  };
}

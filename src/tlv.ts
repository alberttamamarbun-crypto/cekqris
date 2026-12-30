export interface TlvField {
  tag: string;
  value: string;
}

export type TlvResult =
  | { ok: true; fields: TlvField[] }
  | { ok: false; error: string };

export function parseTlv(input: string): TlvResult {
  if (typeof input !== 'string' || input.length === 0) {
    return { ok: false, error: 'Data TLV kosong' };
  }

  const fields: TlvField[] = [];
  const seen = new Set<string>();
  let pos = 0;

  while (pos < input.length) {
    if (pos + 4 > input.length) {
      return { ok: false, error: `Data TLV terpotong pada posisi ${pos}` };
    }

    const tag = input.slice(pos, pos + 2);
    const lenStr = input.slice(pos + 2, pos + 4);

    if (!/^\d{2}$/.test(tag)) {
      return { ok: false, error: `Tag TLV tidak valid pada posisi ${pos}: "${tag}"` };
    }
    if (!/^\d{2}$/.test(lenStr)) {
      return { ok: false, error: `Panjang TLV harus berupa angka pada posisi ${pos}: "${lenStr}"` };
    }

    const length = Number(lenStr);
    if (length === 0) {
      return { ok: false, error: `Panjang TLV nol untuk tag ${tag}` };
    }

    const valueStart = pos + 4;
    const valueEnd = valueStart + length;
    if (valueEnd > input.length) {
      return { ok: false, error: `Nilai tag ${tag} terpotong (butuh ${length} karakter)` };
    }

    if (seen.has(tag)) {
      return { ok: false, error: `Tag TLV ganda: ${tag}` };
    }
    seen.add(tag);

    fields.push({ tag, value: input.slice(valueStart, valueEnd) });
    pos = valueEnd;
  }

  return { ok: true, fields };
}

export function isTemplateTag(tag: string): boolean {
  const n = Number(tag);
  return (n >= 26 && n <= 51) || n === 62 || n === 64;
}

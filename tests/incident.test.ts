import { expect, test } from 'vitest';
import { INCIDENTS, buildChronology, getIncident, type IncidentKind } from '../src/incident';

const KINDS: IncidentKind[] = ['link', 'apk', 'otp', 'transfer'];

test('Semua pilihan kejadian tersedia', () => {
  expect(INCIDENTS.map((item) => item.kind).sort()).toEqual([...KINDS].sort());
  for (const kind of KINDS) {
    const incident = getIncident(kind);
    expect(incident.label.length).toBeGreaterThan(0);
    expect(incident.summary.length).toBeGreaterThan(0);
    expect(incident.steps.length).toBeGreaterThanOrEqual(4);
    for (const step of incident.steps) {
      expect(step.length).toBeGreaterThan(0);
    }
  }
});

test('Langkah darurat sesuai jenis kejadian', () => {
  expect(getIncident('link').steps.join(' ')).toMatch(/tautan/i);
  expect(getIncident('apk').steps.join(' ')).toMatch(/aplikasi/i);
  expect(getIncident('otp').steps.join(' ')).toContain('OTP');
  expect(getIncident('transfer').steps.join(' ')).toMatch(/transfer|dana/i);
});

test('Draf kronologi memuat pilihan kejadian dan bagian yang bisa disalin', () => {
  for (const kind of KINDS) {
    const draft = buildChronology(kind);
    expect(draft).toContain('Kronologi kejadian');
    expect(draft).toContain(`Jenis kejadian: ${getIncident(kind).label}`);
    expect(draft).toContain('[');
    expect(draft.length).toBeGreaterThan(100);
  }
  expect(buildChronology('transfer')).toContain('nominal');
  expect(buildChronology('otp')).toContain('OTP');
  expect(buildChronology('apk')).toContain('.apk');
  expect(buildChronology('link')).toContain('tautan');
});

test('Tidak ada teks yang menyebut aman', () => {
  const texts = INCIDENTS.flatMap((item) => [
    item.label,
    item.summary,
    ...item.steps,
    ...item.chronology,
  ]);
  for (const kind of KINDS) {
    texts.push(buildChronology(kind));
  }
  for (const text of texts) {
    expect(text).not.toMatch(/\baman\b/i);
  }
});

import { Html5Qrcode } from 'html5-qrcode';
import { IMAGE_ERROR, cameraErrorMessage } from './scanner-errors';

export type ScanStartResult =
  | { ok: true }
  | { ok: false; cancelled: true }
  | { ok: false; cancelled: false; error: string };

export type ScanFileResult =
  | { ok: true; text: string }
  | { ok: false; error: string };

async function disposeScanner(scanner: Html5Qrcode): Promise<void> {
  try {
    await scanner.stop();
  } catch {
    // Scanner belum berjalan atau sudah berhenti.
  }
  try {
    scanner.clear();
  } catch {
    // Elemen sudah tidak ada di halaman.
  }
}

export class QrScanner {
  private readonly elementId: string;
  private scanner: Html5Qrcode | null = null;
  private session = 0;
  private starting = false;

  constructor(elementId: string) {
    this.elementId = elementId;
  }

  get isActive(): boolean {
    return this.scanner !== null;
  }

  async start(onResult: (text: string) => void): Promise<ScanStartResult> {
    if (this.scanner || this.starting) {
      return { ok: true };
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
      return { ok: false, cancelled: false, error: 'Kamera tidak didukung di browser ini.' };
    }

    const session = ++this.session;
    this.starting = true;
    try {
      const cameras = await Html5Qrcode.getCameras();
      if (session !== this.session) {
        return { ok: false, cancelled: true };
      }
      if (!cameras || cameras.length === 0) {
        return { ok: false, cancelled: false, error: 'Tidak ada kamera yang terdeteksi di perangkat ini.' };
      }

      const preferred = cameras.find((camera) => /back|rear|environment|belakang/i.test(camera.label));
      const cameraId = (preferred ?? cameras[0]).id;
      const scanner = new Html5Qrcode(this.elementId);
      this.scanner = scanner;

      let handled = false;
      await scanner.start(
        { deviceId: { exact: cameraId } },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.max(100, Math.floor(Math.min(width, height) * 0.7));
            return { width: size, height: size };
          },
        },
        (decodedText) => {
          if (handled || session !== this.session) return;
          handled = true;
          void this.stop().finally(() => onResult(decodedText));
        },
        () => {
          // Gagal membaca satu frame adalah hal biasa saat memindai.
        }
      );

      if (session !== this.session) {
        await disposeScanner(scanner);
        return { ok: false, cancelled: true };
      }
      return { ok: true };
    } catch (err) {
      await this.stop();
      return { ok: false, cancelled: false, error: cameraErrorMessage(err) };
    } finally {
      this.starting = false;
    }
  }

  async scanFile(file: File): Promise<ScanFileResult> {
    const scanner = new Html5Qrcode(this.elementId);
    try {
      const text = await scanner.scanFile(file, false);
      return { ok: true, text };
    } catch {
      return { ok: false, error: IMAGE_ERROR };
    } finally {
      try {
        scanner.clear();
      } catch {
        // Elemen sudah tidak ada di halaman.
      }
    }
  }

  async stop(): Promise<void> {
    this.session++;
    const scanner = this.scanner;
    this.scanner = null;
    if (!scanner) return;
    await disposeScanner(scanner);
  }
}

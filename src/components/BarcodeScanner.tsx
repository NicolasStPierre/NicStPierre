"use client";
import { useEffect, useRef, useState } from "react";
import { validGtin } from "@/lib/barcode";

export type ScanError = "refusee" | "aucune" | "autre";

interface Detector { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> }
declare global {
  interface Window { BarcodeDetector?: { new (o?: { formats: string[] }): Detector } }
}

/** Viseur caméra. BarcodeDetector quand il existe, sinon @zxing/browser. Appelle onDetect avec un code dont le chiffre de contrôle est valide. */
export function BarcodeScanner({ onDetect, onError }: { onDetect: (code: string) => void; onError: (e: ScanError) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);
  const cb = useRef({ onDetect, onError });
  cb.current = { onDetect, onError };

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let controls: { stop: () => void } | undefined;
    const done = (code: string) => {
      if (stopped || !validGtin(code)) return;
      stopped = true;
      cb.current.onDetect(code);
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      } catch (e) {
        const n = (e as DOMException).name;
        cb.current.onError(n === "NotAllowedError" || n === "SecurityError" ? "refusee" : n === "NotFoundError" || n === "OverconstrainedError" ? "aucune" : "autre");
        return;
      }
      if (stopped || !video.current) return stream.getTracks().forEach((t) => t.stop());
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      setLive(true);

      if (window.BarcodeDetector) {
        const det = new window.BarcodeDetector({ formats: ["ean_13", "upc_a", "ean_8", "upc_e"] });
        timer = setInterval(async () => {
          if (!video.current || video.current.readyState < 2) return;
          try { (await det.detect(video.current)).forEach((b) => done(b.rawValue)); } catch { /* image pas prête */ }
        }, 250);
      } else {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const { BarcodeFormat, DecodeHintType } = await import("@zxing/library");
        const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.UPC_A, BarcodeFormat.EAN_8, BarcodeFormat.UPC_E]]]);
        if (stopped) return;
        controls = await new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 }).decodeFromStream(stream, video.current, (res) => {
          if (res) done(res.getText());
        });
      }
    })();

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      controls?.stop();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative mx-5 lg:mx-0 mt-5 h-[300px] overflow-hidden rounded-3xl bg-encre">
      <video ref={video} muted playsInline aria-label="Aperçu de la caméra" className={`absolute inset-0 h-full w-full object-cover ${live ? "" : "hidden"}`} />
      <svg aria-hidden viewBox="0 0 350 300" className="absolute inset-0 h-full w-full" fill="none">
        <path d="M40 90V52Q40 40 52 40H90M260 40H298Q310 40 310 52V90M40 210V248Q40 260 52 260H90M260 260H298Q310 260 310 248V210" stroke="#f3b61f" strokeWidth="5" strokeLinecap="round" />
        {!live && <path d="M96 120v60M102 120v60M110 120v60M115 120v60M124 120v60M130 120v60M137 120v60M146 120v60M152 120v60M160 120v60M168 120v60M175 120v60M183 120v60M190 120v60M200 120v60M207 120v60M215 120v60M224 120v60M231 120v60M240 120v60M250 120v60" stroke="#fff" strokeOpacity=".85" strokeWidth="3" />}
      </svg>
      <div className="balayage absolute inset-x-6 h-[3px] rounded-sm bg-orange" />
    </div>
  );
}

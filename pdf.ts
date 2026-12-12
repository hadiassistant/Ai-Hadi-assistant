/**
 * Generates a crisp multi-page A4 PDF from an HTML string.
 * Loads html2canvas & jsPDF dynamically on demand to keep the core mobile bundle ultra-light,
 * with a clean native Print-to-PDF fallback if offline.
 */
interface PdfEngine {
  html2canvas: (
    el: HTMLElement,
    opts: { scale: number; useCORS: boolean; backgroundColor: string; logging: boolean }
  ) => Promise<HTMLCanvasElement>;
  jsPDF: new (opts: { orientation: 'portrait'; unit: 'mm'; format: 'a4' }) => {
    internal: { pageSize: { getWidth: () => number; getHeight: () => number } };
    addImage: (data: string, fmt: string, x: number, y: number, w: number, h: number) => void;
    addPage: () => void;
    save: (name: string) => void;
  };
}

let cachedEngine: PdfEngine | null = null;

async function loadPdfEngine(): Promise<PdfEngine | null> {
  if (cachedEngine) return cachedEngine;
  try {
    const [h2cMod, jspdfMod] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const html2canvas = (h2cMod as { default?: PdfEngine['html2canvas'] }).default || (h2cMod as unknown as PdfEngine['html2canvas']);
    const jsPDF =
      (jspdfMod as { jsPDF?: PdfEngine['jsPDF']; default?: PdfEngine['jsPDF'] }).jsPDF ||
      (jspdfMod as { default?: { jsPDF?: PdfEngine['jsPDF'] } }).default?.jsPDF ||
      (jspdfMod as { default?: PdfEngine['jsPDF'] }).default;
    if (typeof html2canvas === 'function' && typeof jsPDF === 'function') {
      cachedEngine = { html2canvas, jsPDF };
      return cachedEngine;
    }
  } catch {
    // Fallback to CDN below if local dynamic chunk unavailable
  }

  try {
    const h2cUrl = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm';
    const jspdfUrl = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm';
    const [h2cMod, jspdfMod] = await Promise.all([
      import(/* @vite-ignore */ h2cUrl),
      import(/* @vite-ignore */ jspdfUrl),
    ]);
    const html2canvas = h2cMod.default || h2cMod;
    const jsPDF = jspdfMod.jsPDF || jspdfMod.default?.jsPDF || jspdfMod.default;
    if (typeof html2canvas === 'function' && typeof jsPDF === 'function') {
      cachedEngine = { html2canvas, jsPDF };
      return cachedEngine;
    }
  } catch {
    // Offline or blocked CDN -> fallback to browser print-to-PDF
  }
  return null;
}

function fallbackPrintHtml(htmlContent: string, title: string): void {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(`<!doctype html><html><head><meta charset="utf-8"/><title>${title}</title>
      <style>body{font-family:'Hind Siliguri','Plus Jakarta Sans',sans-serif;padding:24px;color:#0f172a;background:#fff;}</style>
      </head><body>${htmlContent}</body></html>`);
    doc.close();
    setTimeout(() => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => document.body.removeChild(frame), 1500);
    }, 250);
  } else {
    document.body.removeChild(frame);
  }
}

export async function exportHtmlToPdf(htmlContent: string, filename: string): Promise<void> {
  const engine = await loadPdfEngine();
  if (!engine) {
    fallbackPrintHtml(htmlContent, filename);
    return;
  }

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.background = '#ffffff';
  container.style.color = '#0f172a';
  container.style.padding = '36px';
  container.style.fontFamily = "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
  container.style.zIndex = '-1';
  container.innerHTML = htmlContent;
  document.body.appendChild(container);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = await engine.html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new engine.jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 2) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Renders HTML receipt to a crisp high-resolution PNG image and triggers direct download
 * so it saves straight into the user's phone Gallery / Downloads folder.
 */
export async function exportHtmlToReceiptImage(htmlContent: string, filename: string): Promise<boolean> {
  const engine = await loadPdfEngine();
  if (!engine) return false;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '820px';
  container.style.background = '#fffdf7';
  container.style.color = '#0f172a';
  container.style.padding = '32px';
  container.style.fontFamily = "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
  container.style.zIndex = '-1';
  container.innerHTML = htmlContent;
  document.body.appendChild(container);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = await engine.html2canvas(container, {
      scale: 2.2,
      useCORS: true,
      backgroundColor: '#fffdf7',
      logging: false,
    });

    const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png', 1.0));
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    }

    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } finally {
    document.body.removeChild(container);
  }
}

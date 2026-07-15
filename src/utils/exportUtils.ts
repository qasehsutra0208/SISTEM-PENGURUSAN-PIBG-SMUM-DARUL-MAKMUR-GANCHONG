/**
 * Shared utility functions for exporting HTML elements into different formats:
 * PDF, MS Word (.doc), PNG, JPEG, and Formatted Excel (.xls).
 */

// Helper to create a pristine offscreen clone for rendering to PDF or Image
const createPrintableClone = (element: HTMLElement): HTMLElement => {
  const clone = element.cloneNode(true) as HTMLElement;
  
  // Set explicit print-ready width to mimic A4 paper proportion, removing any viewport size distortions
  clone.style.width = "950px"; 
  clone.style.height = "auto";
  clone.style.maxHeight = "none";
  clone.style.overflow = "visible";
  clone.style.position = "absolute";
  clone.style.top = "0";
  clone.style.left = "-9999px"; // Render offscreen
  clone.style.backgroundColor = "#ffffff";
  clone.style.opacity = "1";
  clone.style.visibility = "visible";
  clone.style.padding = "40px";
  clone.style.boxShadow = "none";
  clone.style.borderRadius = "0";
  
  // Ensure child elements with scroll constraints display fully
  clone.querySelectorAll("*").forEach((node) => {
    const el = node as HTMLElement;
    if (el.style) {
      if (el.style.overflowY === "auto" || el.style.overflowY === "scroll" || el.style.overflow === "auto" || el.classList.contains("overflow-y-auto") || el.classList.contains("overflow-x-auto")) {
        el.style.overflow = "visible";
      }
      if (el.style.maxHeight || el.classList.contains("max-h-")) {
        el.style.maxHeight = "none";
        el.style.height = "auto";
      }
    }
  });

  document.body.appendChild(clone);
  return clone;
};

// 1. Export as PDF using html2pdf.js
export const downloadPDF = (elementId: string, filename: string): Promise<void> => {
  const element = document.getElementById(elementId);
  if (!element) {
    alert("Elemen dokumen tidak dijumpai.");
    return Promise.reject("Element not found");
  }

  if ((window as any).html2pdf) {
    const clone = createPrintableClone(element);
    const opt = {
      margin: [10, 10, 10, 10],
      filename: filename.endsWith(".pdf") ? filename : `${filename}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
    };
    
    return (window as any).html2pdf()
      .set(opt)
      .from(clone)
      .save()
      .then(() => {
        if (clone.parentNode) {
          document.body.removeChild(clone);
        }
      })
      .catch((err: any) => {
        console.error("PDF generation failed:", err);
        if (clone.parentNode) {
          document.body.removeChild(clone);
        }
      });
  } else {
    // Fallback to standard window printing if library is not ready
    window.print();
    return Promise.resolve();
  }
};

// 2. Export as MS Word Document (.doc) with complete embedded styling
export const downloadWord = (elementId: string, filename: string): void => {
  const element = document.getElementById(elementId);
  if (!element) {
    alert("Elemen dokumen tidak dijumpai.");
    return;
  }
  const htmlContent = element.innerHTML;
  
  const fullHtml = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset="utf-8">
      <title>${filename}</title>
      <style>
        body { font-family: 'Arial', 'Helvetica', sans-serif; font-size: 11pt; color: #1e293b; line-height: 1.5; padding: 20px; }
        h1 { font-size: 16pt; font-weight: bold; margin-bottom: 4px; color: #0f172a; text-transform: uppercase; }
        h2 { font-size: 11pt; font-weight: bold; margin-bottom: 4px; color: #334155; text-transform: uppercase; }
        h3 { font-size: 12pt; font-weight: bold; text-align: center; margin-bottom: 12px; color: #0f172a; text-transform: uppercase; border-bottom: 2px solid #000000; padding-bottom: 4px; }
        p { margin: 0 0 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 15px; font-size: 10pt; }
        th { background-color: #f1f5f9; border: 1px solid #94a3b8; padding: 6px; font-weight: bold; text-align: left; text-transform: uppercase; }
        td { border: 1px solid #cbd5e1; padding: 6px; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .uppercase { text-transform: uppercase; }
        .bg-slate-50 { background-color: #f8fafc; }
        .bg-slate-100 { background-color: #f1f5f9; }
        .font-mono { font-family: 'Courier New', Courier, monospace; }
        .text-indigo-600 { color: #4f46e5; font-weight: bold; }
        .text-emerald-700 { color: #047857; font-weight: bold; }
        .text-rose-700 { color: #be123c; font-weight: bold; }
        .border-b-4 { border-bottom: 4px double #1e293b; }
        .flex { display: block; } /* fallback for word */
      </style>
    </head>
    <body>
      ${htmlContent}
    </body>
    </html>
  `;
  
  const blob = new Blob(['\ufeff' + fullHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith(".doc") ? filename : `${filename}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// 3. Export as Image (PNG / JPEG) using html2canvas
export const downloadImage = async (elementId: string, filename: string, format: 'png' | 'jpeg'): Promise<void> => {
  const element = document.getElementById(elementId);
  if (!element) {
    alert("Elemen dokumen tidak dijumpai.");
    return;
  }
  
  if ((window as any).html2canvas) {
    const clone = createPrintableClone(element);
    try {
      // Ensure the element is visible during capture for accurate size and rendering
      const canvas = await (window as any).html2canvas(clone, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      const imgData = canvas.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.95);
      
      const a = document.createElement('a');
      a.href = imgData;
      a.download = filename.endsWith(`.${format}`) ? filename : `${filename}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (clone.parentNode) {
        document.body.removeChild(clone);
      }
    } catch (err) {
      console.error("Error generating image:", err);
      alert("Ralat semasa menjana imej. Sila cuba lagi.");
      if (clone.parentNode) {
        document.body.removeChild(clone);
      }
    }
  } else {
    alert("Pustaka pembaca imej (html2canvas) belum dimuatkan sepenuhnya. Sila tunggu seketika.");
  }
};

// 4. Export as Formatted Excel spreadsheet (.xls HTML tables with styling)
export const downloadExcelFormatted = (elementId: string, filename: string): void => {
  const element = document.getElementById(elementId);
  if (!element) {
    alert("Elemen dokumen tidak dijumpai.");
    return;
  }
  const htmlContent = element.innerHTML;
  
  const fullHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <title>${filename}</title>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Laporan PIBG</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
        h1 { font-size: 14pt; font-weight: bold; color: #0f172a; }
        h2 { font-size: 11pt; font-weight: bold; color: #334155; }
        h3 { font-size: 12pt; font-weight: bold; color: #1e293b; text-align: center; }
        table { border-collapse: collapse; margin-top: 15px; }
        th { background-color: #cbd5e1; border: 1px solid #94a3b8; font-weight: bold; padding: 6px; text-transform: uppercase; }
        td { border: 1px solid #e2e8f0; padding: 6px; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .uppercase { text-transform: uppercase; }
        .bg-slate-50 { background-color: #f8fafc; }
        .bg-slate-100 { background-color: #f1f5f9; }
        .text-indigo-600 { color: #4f46e5; }
        .text-emerald-700 { color: #047857; }
        .text-rose-700 { color: #be123c; }
      </style>
    </head>
    <body>
      ${htmlContent}
    </body>
    </html>
  `;
  
  const blob = new Blob(['\ufeff' + fullHtml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith(".xls") ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

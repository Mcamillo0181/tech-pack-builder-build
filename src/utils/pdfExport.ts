import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TechPack } from '../types/techPack';
import {
  calculateRowSizes,
  cleanDefaultText,
  formatMeasurement,
  getBaseSizeIndex,
} from './grading';

const NAVY: [number, number, number] = [15, 41, 66];
const SLATE_700: [number, number, number] = [51, 65, 85];
const SLATE_500: [number, number, number] = [100, 116, 139];
const SLATE_100: [number, number, number] = [241, 245, 249];

function getImageFormat(dataUrl: string): 'PNG' | 'JPEG' {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  return 'JPEG';
}

function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 });
    };
    img.onerror = () => {
      resolve({ width: 800, height: 600 });
    };
    img.src = dataUrl;
  });
}

function extractStyleName(techPack: TechPack): string {
  const styleItem = techPack.style_overview.find((item) =>
    item.label.toLowerCase().includes('style')
  );
  const brandItem = techPack.style_overview.find((item) =>
    item.label.toLowerCase().includes('brand')
  );
  const style = styleItem?.value?.trim() || 'Garment Tech Pack';
  const brand = brandItem?.value?.trim();
  return brand && !style.toLowerCase().includes(brand.toLowerCase())
    ? `${brand} — ${style}`
    : style;
}

function formatPdfValue(value: string, isDefault: boolean): string {
  const { text, hasDefaultMarker } = cleanDefaultText(value);
  const flaggedDefault = isDefault || hasDefaultMarker;
  return flaggedDefault ? `${text} [Default]` : text;
}

export async function exportTechPackPdf(
  techPack: TechPack,
  sketchDataUrl: string | null
): Promise<void> {
  const doc = new jsPDF({
    orientation: techPack.size_range.length > 6 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = 16;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 16) {
      doc.addPage();
      cursorY = 16;
    }
  };

  const addSectionHeading = (num: number, title: string) => {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...NAVY);
    doc.text(`${num}. ${title}`, margin, cursorY);
    cursorY += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 4;
  };

  const getLastY = (): number => {
    const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
    return docWithTable.lastAutoTable?.finalY ?? cursorY;
  };

  // Document Header
  const headerTitle = extractStyleName(techPack);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...NAVY);
  doc.text(headerTitle, margin, cursorY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_700);
  const metaText = `Version ${techPack.version}  |  ${techPack.date}`;
  doc.text(metaText, pageWidth - margin, cursorY, { align: 'right' });

  cursorY += 5.5;
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_500);
  doc.text('Default = a starting value. Confirm it with your factory.', margin, cursorY);
  cursorY += 8;

  // 1. Style Overview
  addSectionHeading(1, 'Style Overview');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Field', 'Specification']],
    body: techPack.style_overview.map((item) => [
      item.label,
      formatPdfValue(item.value, item.is_default),
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', textColor: SLATE_700 },
    },
  });
  cursorY = getLastY() + 6;

  // Flat sketch under Style Overview if uploaded
  if (sketchDataUrl) {
    const dims = await getImageDimensions(sketchDataUrl);
    const maxW = contentWidth;
    const maxH = 70;
    const ratio = Math.min(maxW / dims.width, maxH / dims.height);
    const drawW = dims.width * ratio;
    const drawH = dims.height * ratio;

    ensureSpace(drawH + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...SLATE_700);
    doc.text('Technical Flat Sketch', margin, cursorY);
    cursorY += 3;
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, cursorY, drawW + 4, drawH + 4);
    doc.addImage(
      sketchDataUrl,
      getImageFormat(sketchDataUrl),
      margin + 2,
      cursorY + 2,
      drawW,
      drawH
    );
    cursorY += drawH + 10;
  } else {
    cursorY += 2;
  }

  // 2. Bill of Materials
  addSectionHeading(2, 'Bill of Materials');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Component', 'Description', 'Composition / Spec', 'Colour']],
    body: techPack.bill_of_materials.map((row) => [
      row.component,
      formatPdfValue(row.description, row.is_default),
      row.composition,
      row.colour,
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
  });
  cursorY = getLastY() + 8;

  // 3. Measurement Spec
  addSectionHeading(3, `Measurement Spec (${techPack.unit})`);
  const baseIdx = getBaseSizeIndex(techPack.size_range, techPack.base_size);
  const sizeHeaders = techPack.size_range.map((s, idx) =>
    idx === baseIdx ? `${s} (Base)` : s
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Point of Measure', 'How to Measure', 'Tolerance', 'Grade', ...sizeHeaders]],
    body: techPack.measurements.map((row) => {
      const graded = calculateRowSizes(row, techPack.size_range, techPack.base_size);
      const pointLabel = row.is_default ? `${row.point} [Default]` : row.point;
      return [
        pointLabel,
        row.how_to_measure,
        row.tolerance,
        formatMeasurement(row.grade),
        ...graded.map((val) => formatMeasurement(val)),
      ];
    }),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8, textColor: [15, 23, 42], cellPadding: 2.2 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 32 },
      1: { cellWidth: 42 },
    },
  });
  cursorY = getLastY() + 8;

  // 4. Construction
  addSectionHeading(4, 'Construction');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Detail', 'Specification']],
    body: techPack.construction.map((item) => [
      item.label,
      formatPdfValue(item.value, item.is_default),
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', textColor: SLATE_700 },
    },
  });
  cursorY = getLastY() + 8;

  // 5. Decoration
  addSectionHeading(5, 'Decoration');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Detail', 'Specification']],
    body: techPack.decoration.map((item) => [
      item.label,
      formatPdfValue(item.value, item.is_default),
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', textColor: SLATE_700 },
    },
  });
  cursorY = getLastY() + 8;

  // 6. Labels and Packaging
  addSectionHeading(6, 'Labels and Packaging');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Item', 'Specification']],
    body: techPack.labels_packaging.map((item) => [
      item.label,
      formatPdfValue(item.value, item.is_default),
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', textColor: SLATE_700 },
    },
  });
  cursorY = getLastY() + 8;

  // 7. Open Items
  addSectionHeading(7, 'Open Items');
  const openItems =
    techPack.open_items.length > 0
      ? techPack.open_items.filter((x) => x.trim().length > 0)
      : ['None — all specifications confirmed.'];
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['#', 'Item to Confirm']],
    body: openItems.map((item, i) => [String(i + 1), item]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
    },
  });
  cursorY = getLastY() + 8;

  // 8. Revision Log
  addSectionHeading(8, 'Revision Log');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['Version', 'Date', 'Changes']],
    body: techPack.revision_log.map((entry) => [
      `v${entry.version}`,
      entry.date,
      entry.changes,
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 2.5 },
    alternateRowStyles: { fillColor: SLATE_100 },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold' },
      1: { cellWidth: 30 },
    },
  });

  const slug = headerTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${slug || 'tech-pack'}-v${techPack.version}.pdf`);
}

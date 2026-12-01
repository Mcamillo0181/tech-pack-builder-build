import React, { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, ImagePlus, Trash2, Check, RotateCcw } from 'lucide-react';
import { MeasurementRow, TechPack } from '../types/techPack';
import {
  bumpVersion,
  calculateRowSizes,
  cleanDefaultText,
  formatMeasurement,
  getBaseSizeIndex,
  getTodayDate,
  isToBeSpecified,
} from '../utils/grading';
import { exportTechPackPdf } from '../utils/pdfExport';

interface TechPackPanelProps {
  techPack: TechPack | null;
  sketchDataUrl: string | null;
  onUploadSketch: (dataUrl: string | null) => void;
  onSaveMeasurementEdits: (updatedTechPack: TechPack, syncSummaryNote: string) => void;
}

interface DraftRow {
  base: string;
  tolerance: string;
  grade: string;
}

const DefaultTag: React.FC = () => (
  <span className="inline-block ml-2 rounded px-1.5 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 align-middle whitespace-nowrap">
    Default
  </span>
);

const SpecValue: React.FC<{ value: string; isDefault?: boolean }> = ({
  value,
  isDefault = false,
}) => {
  const { text, hasDefaultMarker } = cleanDefaultText(value);
  const showDefault = isDefault || hasDefaultMarker;
  const unspecified = isToBeSpecified(text);

  return (
    <span className={unspecified ? 'text-slate-400 italic' : 'text-slate-900'}>
      {text}
      {showDefault && <DefaultTag />}
    </span>
  );
};

export const TechPackPanel: React.FC<TechPackPanelProps> = ({
  techPack,
  sketchDataUrl,
  onUploadSketch,
  onSaveMeasurementEdits,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draftRows, setDraftRows] = useState<DraftRow[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (techPack) {
      setDraftRows(
        techPack.measurements.map((row) => ({
          base: formatMeasurement(row.base),
          tolerance: row.tolerance,
          grade: formatMeasurement(row.grade),
        }))
      );
    } else {
      setDraftRows([]);
    }
  }, [techPack]);

  if (!techPack) {
    return (
      <section
        aria-label="Tech Pack Document"
        className="bg-white border border-slate-200 rounded-xl lg:h-[calc(100vh-148px)] min-h-[520px] flex flex-col items-center justify-center p-8 text-center"
      >
        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 mb-4">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <p className="text-base font-medium text-slate-600">
          Your tech pack will appear here.
        </p>
        <p className="mt-1.5 text-xs text-slate-400 max-w-xs">
          Complete the guided sections on the left to generate a factory-ready specification sheet.
        </p>
      </section>
    );
  }

  const styleNameEntry = techPack.style_overview.find((i) =>
    i.label.toLowerCase().includes('style')
  );
  const brandEntry = techPack.style_overview.find((i) =>
    i.label.toLowerCase().includes('brand')
  );
  const garmentEntry = techPack.style_overview.find((i) =>
    i.label.toLowerCase().includes('garment')
  );

  const displayTitle =
    styleNameEntry?.value ||
    [brandEntry?.value, garmentEntry?.value].filter(Boolean).join(' ') ||
    'Garment Tech Pack';

  const baseIdx = getBaseSizeIndex(techPack.size_range, techPack.base_size);

  const hasUnsavedMeasurementChanges = techPack.measurements.some((row, idx) => {
    const draft = draftRows[idx];
    if (!draft) return false;
    return (
      draft.base !== formatMeasurement(row.base) ||
      draft.tolerance !== row.tolerance ||
      draft.grade !== formatMeasurement(row.grade)
    );
  });

  const handleDraftChange = (
    rowIndex: number,
    field: keyof DraftRow,
    value: string
  ) => {
    setDraftRows((prev) =>
      prev.map((item, idx) => (idx === rowIndex ? { ...item, [field]: value } : item))
    );
  };

  const handleDiscardEdits = () => {
    setDraftRows(
      techPack.measurements.map((row) => ({
        base: formatMeasurement(row.base),
        tolerance: row.tolerance,
        grade: formatMeasurement(row.grade),
      }))
    );
  };

  const handleSaveMeasurementChanges = () => {
    const today = getTodayDate();
    const changeDescriptions: string[] = [];
    const syncNotes: string[] = [];

    const updatedMeasurements: MeasurementRow[] = techPack.measurements.map((row, idx) => {
      const draft = draftRows[idx];
      if (!draft) return row;

      const parsedBase = parseFloat(draft.base);
      const nextBase = Number.isFinite(parsedBase) ? parsedBase : row.base;
      const parsedGrade = parseFloat(draft.grade);
      const nextGrade = Number.isFinite(parsedGrade) ? parsedGrade : row.grade;
      const nextTolerance = draft.tolerance.trim() || row.tolerance;

      const pointLower = row.point.toLowerCase();
      let rowChanged = false;

      if (nextBase !== row.base) {
        changeDescriptions.push(
          `${row.point} base changed from ${formatMeasurement(row.base)} to ${formatMeasurement(nextBase)}`
        );
        syncNotes.push(`the ${pointLower} base to ${formatMeasurement(nextBase)}`);
        rowChanged = true;
      }
      if (nextTolerance !== row.tolerance) {
        changeDescriptions.push(
          `${row.point} tolerance changed from ${row.tolerance} to ${nextTolerance}`
        );
        syncNotes.push(`the ${pointLower} tolerance to ${nextTolerance}`);
        rowChanged = true;
      }
      if (nextGrade !== row.grade) {
        changeDescriptions.push(
          `${row.point} grade changed from ${formatMeasurement(row.grade)} to ${formatMeasurement(nextGrade)}`
        );
        syncNotes.push(`the ${pointLower} grade to ${formatMeasurement(nextGrade)}`);
        rowChanged = true;
      }

      return {
        ...row,
        base: nextBase,
        tolerance: nextTolerance,
        grade: nextGrade,
        is_default: rowChanged ? false : row.is_default,
      };
    });

    if (changeDescriptions.length === 0) return;

    const nextVersion = bumpVersion(techPack.version);
    const updatedTechPack: TechPack = {
      ...techPack,
      version: nextVersion,
      date: today,
      measurements: updatedMeasurements,
      revision_log: [
        ...techPack.revision_log,
        {
          version: nextVersion,
          date: today,
          changes: changeDescriptions.join('; '),
        },
      ],
      changes_in_this_version: changeDescriptions,
    };

    const syncNote =
      syncNotes.length === 1
        ? `I changed ${syncNotes[0]} in the table.`
        : `I changed ${syncNotes.join(' and ')} in the table.`;

    onSaveMeasurementEdits(updatedTechPack, syncNote);
  };

  const handleSketchFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadSketch(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      await exportTechPackPdf(techPack, sketchDataUrl);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section
      aria-label="Tech Pack Document"
      className="bg-white border border-slate-200 rounded-xl flex flex-col lg:h-[calc(100vh-148px)] overflow-hidden"
    >
      {/* Top Panel Header */}
      <div className="px-6 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg font-bold text-slate-900">{displayTitle}</h2>
            <span className="font-mono tabular-nums text-xs font-semibold text-[#0F2942] bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
              v{techPack.version}
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {techPack.date}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Default = a starting value. Confirm it with your factory.
          </p>
        </div>
      </div>

      {/* Scrollable 8 Sections */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
        {/* 1. Style Overview */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            1. Style Overview
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            {techPack.style_overview.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex items-baseline justify-between sm:justify-start gap-2 py-1 border-b border-slate-100"
              >
                <dt className="text-slate-500 font-medium min-w-[110px] shrink-0">
                  {item.label}
                </dt>
                <dd className="font-medium">
                  <SpecValue value={item.value} isDefault={item.is_default} />
                </dd>
              </div>
            ))}
          </dl>

          {/* Upload flat sketch */}
          <div className="mt-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleSketchFileChange}
              className="hidden"
            />
            {!sketchDataUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-[#0F2942]" />
                <span>Upload flat sketch</span>
              </button>
            ) : (
              <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Technical Flat Sketch
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => onUploadSketch(null)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
                <img
                  src={sketchDataUrl}
                  alt="Uploaded garment flat sketch"
                  className="max-h-64 w-auto mx-auto rounded border border-slate-200 bg-white object-contain"
                />
              </div>
            )}
          </div>
        </div>

        {/* 2. Bill of Materials */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            2. Bill of Materials
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Component</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3">Composition / Spec</th>
                  <th className="py-2.5 px-3">Colour</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {techPack.bill_of_materials.map((row, idx) => (
                  <tr key={`${row.component}-${idx}`} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {row.component}
                    </td>
                    <td className="py-2.5 px-3">
                      <SpecValue value={row.description} isDefault={row.is_default} />
                    </td>
                    <td className="py-2.5 px-3">
                      <SpecValue value={row.composition} />
                    </td>
                    <td className="py-2.5 px-3">
                      <SpecValue value={row.colour} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Measurement Spec */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 mb-3">
            <div className="flex items-baseline gap-2.5">
              <h3 className="text-sm font-bold text-[#0F2942]">
                3. Measurement Spec
              </h3>
              <span className="text-xs text-slate-500">
                Unit: {techPack.unit}
              </span>
            </div>

            {hasUnsavedMeasurementChanges && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDiscardEdits}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleSaveMeasurementChanges}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-[#0F2942] hover:bg-[#163859] transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save changes
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-2.5 px-3 min-w-[140px]">Point of Measure</th>
                  <th className="py-2.5 px-3 min-w-[160px]">How to Measure</th>
                  <th className="py-2.5 px-2.5 min-w-[90px]">Tolerance</th>
                  <th className="py-2.5 px-2.5 min-w-[74px] text-right">Grade</th>
                  {techPack.size_range.map((size, idx) => (
                    <th
                      key={`${size}-${idx}`}
                      className={`py-2.5 px-2.5 min-w-[68px] text-right whitespace-nowrap ${
                        idx === baseIdx
                          ? 'bg-[#0F2942]/8 text-[#0F2942] font-bold'
                          : ''
                      }`}
                    >
                      {idx === baseIdx ? `${size} (Base)` : size}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {techPack.measurements.map((row, rowIdx) => {
                  const draft = draftRows[rowIdx];
                  const graded = calculateRowSizes(
                    row,
                    techPack.size_range,
                    techPack.base_size
                  );

                  return (
                    <tr key={`${row.point}-${rowIdx}`} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3 font-medium text-slate-900">
                        <span>{row.point}</span>
                        {row.is_default && <DefaultTag />}
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {isToBeSpecified(row.how_to_measure) ? (
                          <span className="text-slate-400 italic">To be specified</span>
                        ) : (
                          row.how_to_measure
                        )}
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          aria-label={`${row.point} tolerance`}
                          value={draft?.tolerance ?? row.tolerance}
                          onChange={(e) =>
                            handleDraftChange(rowIdx, 'tolerance', e.target.value)
                          }
                          className="w-20 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono tabular-nums text-slate-800 focus:outline-none focus:border-[#0F2942]"
                        />
                      </td>
                      <td className="py-1.5 px-2 text-right">
                        <input
                          type="number"
                          step="0.05"
                          aria-label={`${row.point} grade`}
                          value={draft?.grade ?? formatMeasurement(row.grade)}
                          onChange={(e) =>
                            handleDraftChange(rowIdx, 'grade', e.target.value)
                          }
                          className="w-16 text-right rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono tabular-nums text-slate-800 focus:outline-none focus:border-[#0F2942]"
                        />
                      </td>
                      {techPack.size_range.map((size, sIdx) => {
                        const isBase = sIdx === baseIdx;
                        return (
                          <td
                            key={`${size}-${sIdx}`}
                            className={`py-1.5 px-2.5 text-right font-mono tabular-nums ${
                              isBase
                                ? 'bg-[#0F2942]/5 font-semibold text-[#0F2942]'
                                : 'text-slate-800'
                            }`}
                          >
                            {isBase ? (
                              <input
                                type="number"
                                step="0.05"
                                aria-label={`${row.point} base size ${size}`}
                                value={draft?.base ?? formatMeasurement(row.base)}
                                onChange={(e) =>
                                  handleDraftChange(rowIdx, 'base', e.target.value)
                                }
                                className="w-16 text-right rounded border border-[#0F2942]/30 bg-white px-2 py-1 text-xs font-mono tabular-nums font-semibold text-[#0F2942] focus:outline-none focus:border-[#0F2942]"
                              />
                            ) : (
                              formatMeasurement(graded[sIdx])
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Base, tolerance, and grade cells are editable. Click Save changes to recalculate sizes and update the version.
          </p>
        </div>

        {/* 4. Construction */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            4. Construction
          </h3>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {techPack.construction.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-slate-600 shrink-0">{item.label}</span>
                <span className="font-medium sm:text-right">
                  <SpecValue value={item.value} isDefault={item.is_default} />
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Decoration */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            5. Decoration
          </h3>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {techPack.decoration.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-slate-600 shrink-0">{item.label}</span>
                <span className="font-medium sm:text-right">
                  <SpecValue value={item.value} isDefault={item.is_default} />
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Labels and Packaging */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            6. Labels and Packaging
          </h3>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {techPack.labels_packaging.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-slate-600 shrink-0">{item.label}</span>
                <span className="font-medium sm:text-right">
                  <SpecValue value={item.value} isDefault={item.is_default} />
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 7. Open Items */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            7. Open Items
          </h3>
          {techPack.open_items.filter((i) => i.trim().length > 0).length === 0 ? (
            <p className="text-sm text-slate-500 italic">
              None — all specifications confirmed.
            </p>
          ) : (
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-800">
              {techPack.open_items
                .filter((i) => i.trim().length > 0)
                .map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
            </ul>
          )}
        </div>

        {/* 8. Revision Log */}
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] pb-2 border-b border-slate-200 mb-3">
            8. Revision Log
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-24">Version</th>
                  <th className="py-2.5 px-3 w-32">Date</th>
                  <th className="py-2.5 px-3">Changes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {techPack.revision_log.map((entry, idx) => (
                  <tr key={`${entry.version}-${idx}`}>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-[#0F2942]">
                      v{entry.version}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-600">
                      {entry.date}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800">{entry.changes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Panel Footer with Download PDF */}
      <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
        <span className="text-xs text-slate-500">
          8 sections · v{techPack.version}
        </span>
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={isExporting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-semibold hover:bg-[#163859] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isExporting ? 'Generating PDF...' : 'Download PDF'}</span>
        </button>
      </div>
    </section>
  );
};

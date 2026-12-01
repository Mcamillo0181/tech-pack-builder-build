import React from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-new-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg max-w-sm w-full p-6">
        <h2 id="confirm-new-title" className="text-base font-bold text-slate-900">
          Start new tech pack?
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          This clears your current conversation, tech pack details, and uploaded flat sketch.
        </p>
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-[#0F2942] text-sm font-semibold text-white hover:bg-[#163859] transition-colors cursor-pointer"
          >
            Start new tech pack
          </button>
        </div>
      </div>
    </div>
  );
};

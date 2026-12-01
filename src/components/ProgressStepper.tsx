import React from 'react';
import { Check } from 'lucide-react';
import { WORKFLOW_STEPS, WorkflowStep } from '../types/techPack';

interface ProgressStepperProps {
  currentStep: WorkflowStep;
  hasStarted: boolean;
  hasTechPack: boolean;
}

export const ProgressStepper: React.FC<ProgressStepperProps> = ({
  currentStep,
  hasStarted,
  hasTechPack,
}) => {
  const currentIndex = WORKFLOW_STEPS.findIndex((s) => s.id === currentStep);

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 overflow-x-auto">
        <ol className="flex items-center justify-between gap-2 min-w-max">
          {WORKFLOW_STEPS.map((step, index) => {
            const isCompleted =
              hasStarted &&
              (index < currentIndex || (step.id === 'tech_pack' && hasTechPack && currentStep === 'tech_pack'));
            const isCurrent = hasStarted
              ? index === currentIndex && !(step.id === 'tech_pack' && hasTechPack)
              : index === 0;
            const isTechPackReady = step.id === 'tech_pack' && hasTechPack && currentStep === 'tech_pack';

            return (
              <li key={step.id} className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                      isCompleted || isTechPackReady
                        ? 'bg-[#0F2942] text-white'
                        : isCurrent
                        ? 'bg-[#0F2942] text-white ring-4 ring-[#0F2942]/12'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {isCompleted || isTechPackReady ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : (
                      <span className="tabular-nums">{index + 1}</span>
                    )}
                  </span>
                  <span
                    className={`text-xs sm:text-[13px] whitespace-nowrap shrink-0 transition-colors ${
                      isCurrent || isTechPackReady
                        ? 'font-semibold text-[#0F2942]'
                        : isCompleted
                        ? 'font-medium text-slate-700'
                        : 'font-medium text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>

                {index < WORKFLOW_STEPS.length - 1 && (
                  <div
                    className={`hidden xl:block w-5 h-px ${
                      isCompleted ? 'bg-[#0F2942]' : 'bg-slate-200'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};

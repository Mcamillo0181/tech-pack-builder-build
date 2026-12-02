import { useState } from 'react';
import {
  ChatMessage,
  ReviewItem,
  TechPack,
  WorkflowStep,
} from './types/techPack';
import { getTodayDate } from './utils/grading';
import {
  JsonParseReplyError,
  sendTechPackMessage,
} from './services/geminiService';
import { ProgressStepper } from './components/ProgressStepper';
import { ConversationPanel } from './components/ConversationPanel';
import { TechPackPanel } from './components/TechPackPanel';
import { ConfirmModal } from './components/ConfirmModal';

function normalizeTechPackDates(tp: TechPack): TechPack {
  const today = getTodayDate();
  const validDate =
    tp.date && /^\d{4}-\d{2}-\d{2}$/.test(tp.date.trim()) ? tp.date.trim() : today;
  return {
    ...tp,
    date: validDate,
    open_items: (tp.open_items || []).filter((item) => item.trim().length > 0),
    revision_log: (tp.revision_log || []).map((entry) => ({
      ...entry,
      date:
        entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date.trim())
          ? entry.date.trim()
          : today,
    })),
    changes_in_this_version: (tp.changes_in_this_version || []).filter(
      (item) => item.trim().length > 0
    ),
  };
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentStep, setCurrentStep] = useState<WorkflowStep>('style_overview');
  const [activeReviewItems, setActiveReviewItems] = useState<ReviewItem[] | null>(null);
  const [techPack, setTechPack] = useState<TechPack | null>(null);
  const [sketchDataUrl, setSketchDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('Thinking');
  const [error, setError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const sendMessageToAi = async (
    userText: string,
    overrideTechPack?: TechPack | null,
    isTableSync = false
  ) => {
    const userMessage: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      text: userText,
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setError(null);
    setLoadingStatus('Thinking');
    setIsLoading(true);
    if (!isTableSync) {
      setActiveReviewItems(null);
    }

    try {
      const apiMessages = nextHistory.map((m) => ({
        role: m.role,
        text: m.role === 'model' ? m.rawModelJson || m.text : m.text,
      }));

      const { data, rawText } = await sendTechPackMessage(
        apiMessages,
        overrideTechPack !== undefined ? overrideTechPack : techPack,
        isTableSync,
        setLoadingStatus
      );

      if (data.step) {
        setCurrentStep(data.step);
      }

      if (data.type === 'review' && Array.isArray(data.review_items) && data.review_items.length > 0) {
        setActiveReviewItems(data.review_items);
      } else if (!isTableSync) {
        setActiveReviewItems(null);
      }

      let normalizedTp: TechPack | null = null;
      if (!isTableSync && data.type === 'tech_pack' && data.tech_pack) {
        normalizedTp = normalizeTechPackDates(data.tech_pack);
        setTechPack(normalizedTp);
      }

      const isRevision =
        normalizedTp !== null &&
        normalizedTp.version !== '1.0' &&
        normalizedTp.changes_in_this_version.length > 0;

      const aiMessage: ChatMessage = {
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'model',
        text: data.message || 'Updated.',
        rawModelJson: rawText,
        changesInThisVersion: isRevision ? normalizedTp?.changes_in_this_version : undefined,
        reviewItems:
          data.type === 'review' && Array.isArray(data.review_items) && data.review_items.length > 0
            ? data.review_items
            : undefined,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: unknown) {
      if (err instanceof JsonParseReplyError) {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-err-${Date.now()}`,
            role: 'model',
            text: 'Something went wrong, please try again',
          },
        ]);
      } else {
        let message =
          err instanceof Error ? err.message : 'Something went wrong, please try again';
        try {
          const parsed = JSON.parse(message) as { error?: { message?: string } };
          if (parsed?.error?.message) {
            message = parsed.error.message;
          }
        } catch {
          // Keep plain message
        }
        setError(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveMeasurementEdits = (
    updatedTechPack: TechPack,
    syncSummaryNote: string
  ) => {
    setTechPack(updatedTechPack);
    sendMessageToAi(syncSummaryNote, updatedTechPack, true);
  };

  const handleRequestNewTechPack = () => {
    if (messages.length === 0 && !techPack && !sketchDataUrl) {
      return;
    }
    setIsConfirmOpen(true);
  };

  const handleConfirmReset = () => {
    setIsConfirmOpen(false);
    setMessages([]);
    setCurrentStep('style_overview');
    setActiveReviewItems(null);
    setTechPack(null);
    setSketchDataUrl(null);
    setError(null);
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0">
            Tech Pack Builder
          </span>

          <button
            type="button"
            onClick={handleRequestNewTechPack}
            disabled={messages.length === 0 && !techPack && !sketchDataUrl}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start new tech pack
          </button>
        </div>
      </header>

      {/* 8-Step Progress Bar */}
      <ProgressStepper
        currentStep={currentStep}
        hasStarted={messages.length > 0}
        hasTechPack={techPack !== null}
      />

      {/* Two-Column Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5">
            <ConversationPanel
              messages={messages}
              isLoading={isLoading}
              loadingLabel={loadingStatus}
              error={error}
              activeReviewItems={activeReviewItems}
              onSendMessage={(text) => sendMessageToAi(text)}
              onDismissError={() => setError(null)}
            />
          </div>
          <div className="lg:col-span-7">
            <TechPackPanel
              techPack={techPack}
              sketchDataUrl={sketchDataUrl}
              onUploadSketch={setSketchDataUrl}
              onSaveMeasurementEdits={handleSaveMeasurementEdits}
            />
          </div>
        </div>
      </main>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}

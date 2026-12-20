import { useState } from 'react';
import { Check, Lightbulb } from 'lucide-react';
import { useSim } from '../store';
import type { Prediction } from '../types';
import { cx } from '../utils';

function PredictionCardBody({
  stepId,
  stepTitle,
  pred,
  onAnswer,
  onDismiss,
}: {
  stepId: string;
  stepTitle: string;
  pred: Prediction;
  onAnswer: (stepId: string, choice: number) => void;
  onDismiss: (stepId: string) => void;
}) {
  const [chosen, setChosen] = useState<number | null>(null);

  return (
    <div className="ink-pill pointer-events-auto w-[min(520px,92%)] rounded-2xl bg-panel/98 p-4 backdrop-blur" role="dialog" aria-label="Prediction question">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-warn">
        <Lightbulb size={13} /> Predict — {stepTitle}
      </div>
      <p className="text-[14px] font-medium leading-snug text-ink">{pred.question}</p>
      <div className="mt-3 space-y-1.5">
        {pred.options.map((opt, i) => {
          const isChosen = chosen === i;
          const isCorrect = i === pred.correct;
          const revealed = chosen !== null;
          return (
            <button
              key={opt}
              disabled={revealed}
              onClick={() => setChosen(i)}
              className={cx(
                'flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[13px] leading-snug transition-colors',
                revealed && isCorrect ? 'border-ok/60 bg-ok/10 text-ink' : revealed && isChosen ? 'border-bad/60 bg-bad/10 text-ink' : 'border-line bg-bg2 text-ink2 hover:border-line2 hover:text-ink',
              )}
            >
              <span>{opt}</span>
              {revealed && isCorrect && <Check size={14} className="shrink-0 text-ok" />}
            </button>
          );
        })}
      </div>
      {chosen !== null && (
        <div className="mt-3">
          <p className="text-[12.5px] leading-relaxed text-ink2">{pred.explanation}</p>
          <button
            onClick={() => onAnswer(stepId, chosen)}
            className="ink-pill mt-3 w-full rounded-lg bg-live-soft px-3 py-2 text-[13px] font-semibold text-ink transition-opacity hover:opacity-90"
          >
            Continue simulation
          </button>
        </div>
      )}
      {chosen === null && (
        <button onClick={() => onDismiss(stepId)} className="mt-2.5 text-[11.5px] text-ink3 underline-offset-2 hover:text-ink2 hover:underline">
          Skip this question
        </button>
      )}
    </div>
  );
}

export function PredictionCard() {
  const pendingId = useSim((s) => s.pendingPrediction);
  const flat = useSim((s) => s.flat);
  const answer = useSim((s) => s.answerPrediction);
  const dismiss = useSim((s) => s.dismissPrediction);

  const step = flat.find((f) => f.step.id === pendingId)?.step;
  if (!pendingId || !step?.prediction) return null;

  return (
    <PredictionCardBody
      key={pendingId}
      stepId={step.id}
      stepTitle={step.title}
      pred={step.prediction}
      onAnswer={answer}
      onDismiss={dismiss}
    />
  );
}

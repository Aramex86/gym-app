/* features/model-plan/ui/ReviewView — FSAA features layer UI for reviewing model output.
   Renders preview content and actions to accept or keep the current/template plan. */

import type { ReactNode } from 'react';
import type { PlanContent } from '@entities/plan';
import { MODEL_PLAN_COPY } from '../config/copy';
import { Button } from '@shared/ui/atoms/Button';
import styles from './ModelPlanFlow.module.css';

export interface ReviewViewProps {
  /** Ready plan content to preview and save. */
  content: Extract<PlanContent, { status: 'ready' }>;
  /**
   * Preview renderer owned by the caller.
   * Use this when the preview comes from another layer.
   */
  preview: (content: Extract<PlanContent, { status: 'ready' }>) => ReactNode;
  /** Called when the user accepts the reviewed plan. */
  onAccept(): void;
  /** Called when the user keeps current/template plan instead of accepting. */
  onKeep(): void;
  /** Label for the keep action based on whether a current plan exists. */
  keepLabel: string;
  /** True while the plan is being saved. */
  saving: boolean;
  /** Save error flag; when true, an alert line is shown. */
  saveFailed: boolean;
}

/** Review state content with preview, accept/keep actions, and optional save error alert. */
export function ReviewView({ content, preview, onAccept, onKeep, keepLabel, saving, saveFailed }: ReviewViewProps) {
  return (
    <section className={styles.screen}>
      <p className={`text-body ${styles.text}`}>{content.explanation ?? 'Проверь план перед сохранением.'}</p>
      <div className={styles.preview}>{preview(content)}</div>
      {saveFailed ? (
        <p role="alert" className={styles.error}>
          Не удалось сохранить план. Попробуй ещё раз.
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button variant="quiet" onClick={onKeep}>
          {keepLabel}
        </Button>
        <Button variant="model" onClick={onAccept} disabled={saving}>
          {MODEL_PLAN_COPY.accept}
        </Button>
      </div>
    </section>
  );
}

import { type FormEvent, useId, useState } from 'react';
import styles from './CodeDialog.module.css';

/* shared/ui/molecules/CodeDialog — FSAA shared/ui/molecules layer:
   a small code-entry dialog with local state only, no storage and no network side effects. */

export interface CodeDialogProps {
  /** Dialog heading. */
  title: string;
  /** Label text for the code input field. */
  text: string;
  /** Error text under the input; hidden when omitted. */
  error?: string;
  /** Text for the submit action. */
  submitLabel: string;
  /** Text for the cancel action. */
  cancelLabel: string;
  /**
   * Called with the current input value after successful submit.
   * Do not use this component for multi-field or async-validated forms.
   */
  onSubmit: (code: string) => void;
  /** Called when the user presses cancel. */
  onCancel: () => void;
}

/**
 * Renders a compact dialog for one access-code input and two actions.
 * Keeps value in local component state only.
 */
export function CodeDialog({ title, text, error, submitLabel, cancelLabel, onSubmit, onCancel }: CodeDialogProps) {
  const titleId = useId();
  const inputId = useId();
  const [code, setCode] = useState('');
  const isSubmitDisabled = code.trim().length === 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitDisabled) return;
    onSubmit(code);
  }

  return (
    <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.label} htmlFor={inputId}>
          {text}
        </label>
        <input
          id={inputId}
          type="password"
          className={styles.input}
          value={code}
          // WHY: Step 7 requires no code suggestions/history for this field.
          autoComplete="off"
          onChange={(event) => setCode(event.currentTarget.value)}
        />
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="submit" className={styles.submit} disabled={isSubmitDisabled}>
            {submitLabel}
          </button>
        </div>
      </form>
    </section>
  );
}

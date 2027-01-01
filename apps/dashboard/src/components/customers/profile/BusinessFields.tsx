'use client';

import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { QUESTION_GROUPS, questionsFor, type AnswerDraft } from '@/lib/data/industryRules';
import type { Industry, Question } from '@/types/customerApp';

const NOT_ANSWERED = { value: '', label: 'Not answered' };

const optionsOf = (q: Question) => [
  NOT_ANSWERED,
  ...(q.type === 'yes-no'
    ? [
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No' },
      ]
    : (q.options ?? []).map((o) => ({ value: o, label: o }))),
];

/**
 * The questions the customer app asks at sign-up, for one industry: used on Add customer and to
 * correct the details later. Every answer may be left out.
 */
export function BusinessFields({
  industry,
  draft,
  errors,
  onChange,
}: {
  industry: Industry;
  draft: AnswerDraft;
  /** By question key. */
  errors: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const questions = questionsFor(industry);
  return (
    <div className="@container grid gap-6">
      {QUESTION_GROUPS.map((group) => (
        <fieldset key={group.id}>
          <legend className="mb-2.5 text-[13px] font-bold">{group.label}</legend>
          <div className="grid grid-cols-2 items-start gap-3 @max-[300px]:grid-cols-1 @min-[560px]:grid-cols-3 @min-[900px]:grid-cols-4">
            {questions
              .filter((q) => q.group === group.id)
              .map((q) => (
                <Field
                  key={q.key}
                  spacing="none"
                  label={q.unit === 'a day' || q.unit === '%' ? `${q.label} (${q.unit})` : q.label}
                  hint={q.hint}
                  error={errors[q.key]}
                >
                  {(p) =>
                    q.type === 'number' ? (
                      <Input
                        {...p}
                        tone="card"
                        inputMode="numeric"
                        autoComplete="off"
                        suffix={q.unit === 'sq ft' ? 'sq ft' : undefined}
                        value={draft[q.key] ?? ''}
                        onChange={(e) => onChange(q.key, e.target.value)}
                      />
                    ) : (
                      <Select
                        {...p}
                        tone="card"
                        value={draft[q.key] ?? ''}
                        onChange={(e) => onChange(q.key, e.target.value)}
                        options={optionsOf(q)}
                      />
                    )
                  }
                </Field>
              ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/**
 * Buchung bestätigen oder absagen — 3-Schritt-Wizard.
 * Steps: 1) Angefragte Buchung wählen → 2) Raum, Zeitraum, Mieter, Zahlung prüfen → 3) Bestätigen oder Absagen.
 * Reads: buchungen (nur buchungsstatus = angefragt). Writes: buchungen (buchungsstatus, via flow.actions).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldNumber, fieldLookup } from '@/lib/journey';
import { useBuchungBestaetigenFlow } from '@/lib/journey/flows/BuchungBestaetigen';
import { formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

function fmtDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy HH:mm');
  } catch {
    return iso;
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="text-sm text-muted-foreground sm:w-40 shrink-0">{label}</dt>
      <dd className="text-sm font-medium text-foreground min-w-0 break-words">{value || '—'}</dd>
    </div>
  );
}

export default function BuchungBestaetigenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungBestaetigenFlow({
    steps: { buchungen: 1 },
    items: {
      buchungen: (b, ctx) => ({
        id: b.id,
        title: `${fieldText(b, 'vorname')} ${fieldText(b, 'nachname')}`.trim() || tx('Ohne Name'),
        subtitle: `${ctx.ref('raum') ?? ''} · ${fmtDateTime(fieldDate(b, 'beginn'))}`,
      }),
    },
    where: {
      buchungen: b => fieldLookup(b, 'buchungsstatus')?.key === 'angefragt',
    },
  });

  const selectedId = flow.pick('buchungen').selectedId;
  const record = selectedId ? flow.picks.buchungen.recordOf(selectedId) : undefined;

  return (
    <IntentWizardShell
      title={tx('Buchung bestätigen oder absagen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{ description: tx('Prüfe eine angefragte Buchung und bestätige oder sage sie ab.'), needs: [tx('Eine angefragte Buchung')] }}
    >
      <WizardStep label={tx('Buchung')} description={tx('Welche angefragte Buchung möchtest du bearbeiten?')}>
        <EntitySelectStep
          {...flow.picks.buchungen.select}
          {...flow.pick('buchungen')}
          searchPlaceholder={tx('Name oder Verein …')}
          emptyText={tx('Es gibt keine angefragte Buchung.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Raum, Zeitraum, Mieter und Zahlungsstatus im Blick.')}>
        {record ? (
          <div className="space-y-4">
            <dl className="space-y-3 rounded-xl border border-border bg-card p-4 overflow-hidden">
              <Row label={tx('Raum')} value={flow.picks.buchungen.refLabel(record, 'raum') ?? ''} />
              <Row label={tx('Beginn')} value={fmtDateTime(fieldDate(record, 'beginn'))} />
              <Row label={tx('Ende')} value={fmtDateTime(fieldDate(record, 'ende'))} />
              <Row
                label={tx('Mietpreis')}
                value={fieldNumber(record, 'mietpreis') != null ? formatCurrency(fieldNumber(record, 'mietpreis') as number) : ''}
              />
              <Row label={tx('Mieter')} value={`${fieldText(record, 'vorname')} ${fieldText(record, 'nachname')}`.trim()} />
              <Row label={tx('Verein')} value={fieldText(record, 'verein')} />
              <Row label={tx('Zahlungsstatus')} value={fieldLookup(record, 'zahlungsstatus')?.label ?? ''} />
              <Row label={tx('Buchungsstatus')} value={fieldLookup(record, 'buchungsstatus')?.label ?? ''} />
            </dl>
            <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Entscheiden')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>
      <WizardStep label={tx('Entscheiden')} description={tx('Bestätigen oder absagen — eine Absage gibt den Raum wieder frei.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Der Buchungsstatus wird geändert. Bei einer Absage ist die Zeit des Raums wieder frei.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          next={[
            { label: tx('Nächste Buchung prüfen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Buchung telefonisch anlegen'), href: '#/intents/buchung-intern-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

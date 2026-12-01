/**
 * Buchung telefonisch anlegen — 5-Schritt-Wizard.
 * Steps: 1) Raum auswählen → 2) Beginn und Ende → 3) Mietdauer → 4) Kontaktdaten & Anlass → 5) Prüfen & speichern.
 * Reads: raeume (Auswahl), buchungen (Belegung per useOccupancy). Writes: buchungen (Zahlungsstatus „offen“ fix, Preis/Status setzen Tools).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldNumber, fieldLookup, useOccupancy } from '@/lib/journey';
import { useBuchungInternAnlegenFlow } from '@/lib/journey/flows/BuchungInternAnlegen';
import { tx } from '@/i18n';

export default function BuchungInternAnlegenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungInternAnlegenFlow({
    steps: {
      raum: 1,
      beginn: 2, ende: 2,
      mietdauer_stunden: 3,
      vorname: 4, nachname: 4, verein: 4, vereins_webseite: 4, email: 4, telefon: 4, anlass: 4,
    },
    items: {
      raum: r => ({
        id: r.id,
        title: fieldLookup(r, 'raumname')?.label ?? fieldText(r, 'hausmeister_vorname'),
        subtitle: tx`${fieldNumber(r, 'groesse_qm') ?? '?'} m² · ${fieldNumber(r, 'stundensatz') ?? '?'} € pro Stunde`,
      }),
    },
  });

  const form = flow.forms.buchungen;
  const raumId = (form.get('raum') as string | null) ?? null;
  const beginn = (form.get('beginn') as string | null) ?? null;
  const ende = (form.get('ende') as string | null) ?? null;
  const belegung = useOccupancy(flow.port, 'buchungen', { resource: raumId });
  const hasRange = Boolean(raumId && beginn && ende);
  const rangeFree = hasRange ? belegung.isFree(beginn, ende, raumId) : true;
  const overlapMessage = tx('Der Raum ist in diesem Zeitraum schon gebucht.');

  return (
    <IntentWizardShell
      title={tx('Buchung telefonisch anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Anfrage am Telefon oder vor Ort als Buchung erfassen.'),
        needs: [tx('Gewünschter Raum und Zeitraum'), tx('Name, E-Mail und Telefon des Mieters'), tx('Anlass der Buchung')],
      }}
    >
      <WizardStep label={tx('Raum')} description={tx('Welchen Raum möchte der Mieter buchen?')}>
        <EntitySelectStep {...flow.picks.raum.select} {...flow.pick('raum')} searchPlaceholder={tx('Raum suchen …')} />
      </WizardStep>

      <WizardStep label={tx('Zeitraum')} description={tx('Wann beginnt und endet die Nutzung?')} needs={['raum']}>
        <div className="space-y-4">
          <Bound form={form} name="beginn" />
          <Bound form={form} name="ende" />
          {hasRange && (
            rangeFree ? (
              <p className="flex items-center gap-2 text-sm text-emerald-700">
                <IconCircleCheck size={16} className="shrink-0" />
                {tx('Der Raum ist in diesem Zeitraum frei.')}
              </p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-destructive">
                <IconAlertTriangle size={16} className="shrink-0" />
                {overlapMessage}
              </p>
            )
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => {
              const valid = flow.validateStep(2);
              if (valid && !rangeFree) return overlapMessage;
              return valid;
            }}
            nextStepLabel={tx('Mietdauer')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Mietdauer')} description={tx('Für wie viele Stunden wird der Raum gemietet?')}>
        <div className="space-y-4">
          <Bound form={form} name="mietdauer_stunden" hint={tx('Der Mietpreis wird daraus automatisch berechnet.')} />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Kontaktdaten')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Mieter')} description={tx('Wer bucht und wofür?')}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={form} name="vorname" />
            <Bound form={form} name="nachname" />
          </div>
          <Bound form={form} name="verein" />
          <Bound form={form} name="vereins_webseite" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={form} name="email" />
            <Bound form={form} name="telefon" />
          </div>
          <Bound form={form} name="anlass" rows={3} />
          <StepNav onBack={() => setStep(3)} onNext={() => flow.validateStep(4)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} description={tx('Alles richtig? Dann speichern.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'zahlungsstatus', label: tx('Zahlungsstatus'), value: tx('Offen') }]}
            whatHappensNext={tx('Mietpreis und Buchungsstatus werden vom System gesetzt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          whatHappensNext={tx('Die Buchung kann jetzt bestätigt oder abgesagt werden.')}
          next={[
            { label: tx('Buchung bestätigen'), href: '#/intents/buchung-bestaetigen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

/**
 * src/pages/views/PraesentationView.tsx — Raumanzeige (beamer / kiosk), route #/ansicht/praesentation.
 * Shows per room photo, size, seating, equipment, event types and the next occupied times WITHOUT names.
 */
import { format, parseISO } from 'date-fns';
import { useLiveRecords } from '@/hooks/useLiveRecords';
import { useClock } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { RaumBuchenQr } from '@/components/widgets/JoinQr';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';

export default function PraesentationView() {
  const raeume = useLiveRecords('raeume', { intervalMs: 10000 });
  const buchungen = useLiveRecords('buchungen', { intervalMs: 10000 });
  const clock = useClock();
  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");
  const big = { fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' } as const;
  const text = { fontSize: 'clamp(1.5rem, 2.8vh, 3rem)' } as const;

  const next = (raumId: string) => buchungen.records
    .filter(b => extractRecordId(b.fields.raum) === raumId
      && lookupKey(b.fields.buchungsstatus) !== 'abgesagt'
      && (b.fields.ende ?? '') >= nowKey)
    .sort((a, b) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? ''))
    .slice(0, 3);

  const failed = (raeume.error && raeume.records.length === 0) ? raeume : (buchungen.error && buchungen.records.length === 0) ? buchungen : null;

  return (
    <main className="min-h-dvh bg-background p-10 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 4.5vh, 4.5rem)' }}>{tx('Raumanzeige')}</h1>
        <div className="flex items-center gap-6" style={big}>
          {!raeume.stale && <span className="flex items-center gap-2 text-emerald-600"><span className="inline-block h-3 w-3 rounded-full bg-emerald-500" />{tx('Live')}</span>}
          <span>{countOf('raeume', raeume.records.length, appLabel('raeume'))}</span>
        </div>
      </div>
      {failed && (
        <p role="alert" data-live-error className="mt-4 text-destructive" style={text}>
          {failed.unauthorized ? tx('Bitte melde dich an, um diese Ansicht zu sehen.') : tx('Die Daten konnten nicht geladen werden.')}
        </p>
      )}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {raeume.records.map(r => {
          const f = r.fields;
          const slots = next(r.record_id);
          return (
            <section key={r.record_id} className="overflow-hidden rounded-3xl border bg-card">
              {f.foto ? <img src={f.foto} alt="" className="h-[22vh] w-full object-cover" /> : <div className="h-[22vh] w-full bg-muted" />}
              <div className="space-y-3 p-6">
                <h2 className="font-semibold" style={text}>{f.raumname?.label ?? '—'} · {f.groesse_qm ?? '—'} m²</h2>
                <p className="text-muted-foreground" style={big}>{f.bestuhlung?.label ?? '—'}</p>
                <p style={big}>{(f.ausstattung ?? []).map(a => a.label).join(' · ')}</p>
                <p className="text-muted-foreground" style={big}>{(f.veranstaltungsarten ?? []).map(v => v.label).join(' · ')}</p>
                <div className="border-t pt-3" style={big}>
                  <p className="font-medium">{tx('Nächste belegte Zeiten')}</p>
                  {slots.length === 0
                    ? <p className="text-emerald-600">{tx('Aktuell frei')}</p>
                    : slots.map(b => (
                        <p key={b.record_id}>
                          {b.fields.beginn ? format(parseISO(b.fields.beginn), 'EEE d. MMM, HH:mm', { locale: dateFnsLocale() }) : '—'}
                          {' – '}{b.fields.ende ? format(parseISO(b.fields.ende), 'HH:mm') : ''}
                        </p>
                      ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-8 flex items-center gap-6">
        <RaumBuchenQr size="20vh" />
        <p style={big}>{tx('Raum online buchen')}</p>
      </div>
    </main>
  );
}

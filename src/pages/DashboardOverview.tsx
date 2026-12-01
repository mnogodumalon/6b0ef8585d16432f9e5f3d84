import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { IconAlertTriangle, IconCalendarPlus, IconCheck, IconCreditCard, IconDeviceDesktop, IconRuler2 } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { extractRecordId } from '@/services/livingAppsService';
import { formatCurrency, formatDateTime, lookupKey } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import type { EnrichedBuchungen } from '@/types/enriched';

const OPEN_NEXT = 3;

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { raeume } = data;
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'buchungen') return undefined;
      if (lookupKey(top.record.fields.buchungsstatus) !== 'angefragt') return undefined;
      const go = flowActionFor('buchungen', 'buchungsstatus', top.record.record_id, 'bestaetigt');
      return go ? { label: tx('Buchung bestätigen'), onClick: () => { go(); } } : undefined;
    },
  });
  const clock = useClock();
  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");

  // Abgesagte Buchungen sind überall ausgeblendet — ihre Zeit ist wieder frei.
  const aktive = useMemo(
    () => crud.enriched.buchungen.filter(b => lookupKey(b.fields.buchungsstatus) !== 'abgesagt'),
    [crud.enriched.buchungen],
  );
  const byBeginn = (a: EnrichedBuchungen, b: EnrichedBuchungen) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? '');
  const angefragt = useMemo(() => aktive.filter(b => lookupKey(b.fields.buchungsstatus) === 'angefragt').sort(byBeginn), [aktive]);
  const zahlungOffen = useMemo(
    () => aktive.filter(b => lookupKey(b.fields.zahlungsstatus) !== 'bezahlt_karte').sort(byBeginn),
    [aktive],
  );
  const anstehend = useMemo(
    () => aktive.filter(b => lookupKey(b.fields.buchungsstatus) === 'bestaetigt' && (b.fields.ende ?? '') >= nowKey).sort(byBeginn),
    [aktive, nowKey],
  );

  const who = (b: EnrichedBuchungen) => b.fields.verein || [b.fields.vorname, b.fields.nachname].filter(Boolean).join(' ') || '—';
  const raumOf = (b: EnrichedBuchungen) => {
    const r = data.raeumeMap.get(extractRecordId(b.fields.raum) ?? '');
    return r?.fields.raumname?.label ?? '';
  };
  const when = (b: EnrichedBuchungen) => (b.fields.beginn ? format(parseISO(b.fields.beginn), 'EEE d. MMM, HH:mm', { locale: dateFnsLocale() }) : '—');

  const confirmAction = (b: EnrichedBuchungen) => {
    const go = flowActionFor('buchungen', 'buchungsstatus', b.record_id, 'bestaetigt');
    return go ? { label: tx('Bestätigen'), onClick: () => { go(); } } : undefined;
  };

  const urgent = angefragt[0];
  const urgentConfirm = urgent ? confirmAction(urgent) : undefined;

  const nextTimes = (raumId: string) =>
    anstehend.filter(b => extractRecordId(b.fields.raum) === raumId).slice(0, OPEN_NEXT);

  const kontext = angefragt.length > 0
    ? tx`${namen(angefragt.map(b => who(b)))} warten auf deine Bestätigung.`
    : anstehend.length > 0
      ? tx`Als Nächstes: ${who(anstehend[0])} — ${raumOf(anstehend[0])}, ${when(anstehend[0])}.`
      : tx('Keine offenen Anfragen — alle Räume sind frei von Terminen.');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{kontext}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="#/ansicht/praesentation"><IconDeviceDesktop size={16} className="shrink-0" /> {tx('Raumanzeige')}</a>
          </Button>
          <Button asChild size="sm">
            <a href="#/intents/buchung-intern-anlegen"><IconCalendarPlus size={16} className="shrink-0" /> {tx('Buchung telefonisch anlegen')}</a>
          </Button>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        hero={urgent && (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={urgentConfirm ?? { label: tx('Anfrage ansehen'), onClick: () => crud.buchungen.openDetail(urgent) }}
          >
            <b>{countOf('buchungen', angefragt.length, appLabel('buchungen'))}</b> {tx('angefragt')} — {who(urgent)}, {raumOf(urgent)}, {when(urgent)}.
          </HeroBanner>
        )}
        kpis={(
          <StatStrip>
            <StatStripItem
              title={tx('Zahlung offen')}
              value={zahlungOffen.length}
              icon={<IconCreditCard size={16} />}
              tone={zahlungOffen.length > 0 ? 'warning' : 'default'}
            />
            <StatStripItem title={tx('Bestätigt, anstehend')} value={anstehend.length} icon={<IconCheck size={16} />} />
          </StatStrip>
        )}
        primary={(
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{tx('Raumanzeige')}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {raeume.map(r => {
                const f = r.fields;
                const next = nextTimes(r.record_id);
                return (
                  <button
                    key={r.record_id}
                    type="button"
                    onClick={() => crud.raeume.openDetail(r)}
                    className="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-sm transition-shadow hover:shadow-md"
                  >
                    {f.foto
                      ? <img src={f.foto} alt="" className="h-40 w-full object-cover" />
                      : <div className="h-40 w-full bg-muted" />}
                    <div className="min-w-0 space-y-2 p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="truncate text-base font-semibold">{f.raumname?.label ?? '—'}</h3>
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <IconRuler2 size={14} className="shrink-0" /> {f.groesse_qm ?? '—'} m²
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{f.bestuhlung?.label ?? '—'}</p>
                      <div className="flex flex-wrap gap-1">
                        {(f.ausstattung ?? []).map(a => (
                          <span key={a.key} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{a.label}</span>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">{(f.veranstaltungsarten ?? []).map(v => v.label).join(' · ')}</p>
                      <div className="border-t pt-2">
                        <p className="text-xs font-medium">{tx('Nächste belegte Zeiten')}</p>
                        {next.length === 0
                          ? <p className="text-xs text-emerald-600">{tx('Aktuell frei')}</p>
                          : next.map(b => (
                              <p key={b.record_id} className="truncate text-xs text-muted-foreground">
                                {formatDateTime(b.fields.beginn)} – {b.fields.ende ? format(parseISO(b.fields.ende), 'HH:mm') : ''}
                              </p>
                            ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        aside={(
          <>
            <WorkList
              title={tx('Neue Anfragen')}
              items={angefragt.map(b => ({
                id: b.record_id,
                title: who(b),
                secondLine: <><span className="font-medium text-amber-600">{tx('Angefragt')}</span><span className="text-muted-foreground"> · {raumOf(b)} · {when(b)}</span></>,
                action: confirmAction(b),
              }))}
              onItemClick={id => { const b = angefragt.find(x => x.record_id === id); if (b) crud.buchungen.openDetail(b); }}
              empty={{
                text: anstehend[0] ? tx`Keine offenen Anfragen — nächste Buchung: ${who(anstehend[0])}, ${when(anstehend[0])}` : tx('Keine offenen Anfragen'),
                action: { label: tx('Buchung anlegen'), onClick: () => { window.location.hash = '/intents/buchung-intern-anlegen'; } },
              }}
            />
            <WorkList
              title={tx('Zahlung offen')}
              items={zahlungOffen.map(b => ({
                id: b.record_id,
                title: who(b),
                secondLine: <><span className="font-medium text-destructive">{formatCurrency(b.fields.mietpreis)}</span><span className="text-muted-foreground"> · {raumOf(b)} · {when(b)}</span></>,
              }))}
              onItemClick={id => { const b = zahlungOffen.find(x => x.record_id === id); if (b) crud.buchungen.openDetail(b); }}
              empty={{ text: tx('Alles bezahlt.') }}
            />
          </>
        )}
      />
      {crud.surfaces}
    </div>
  );
}

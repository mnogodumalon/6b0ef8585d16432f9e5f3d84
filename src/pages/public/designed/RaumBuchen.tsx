// Generated from the plan — the page „raum-buchen“: its workings are the hook, its look the design.
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { ENTRY_DESIGNS } from '@/config/designs';
import { useRaumBuchenPage } from '@/lib/journey/pages/RaumBuchen';

export default function RaumBuchen() {
  const page = useRaumBuchenPage();
  // beginn/ende are date-with-time fields: the night-range calendar only writes days (YYYY-MM-DD) and the
  // platform refuses that — so each is drawn by its own date-time picker.
  return <DesignedEntry page={{ ...page, entry: { ...page.entry, booking: null } }} design={ENTRY_DESIGNS['raum-buchen']} />;
}

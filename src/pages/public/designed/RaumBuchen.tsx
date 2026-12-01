// Generated from the plan — the page „raum-buchen“: its workings are the hook, its look the design.
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { ENTRY_DESIGNS } from '@/config/designs';
import { useRaumBuchenPage } from '@/lib/journey/pages/RaumBuchen';

export default function RaumBuchen() {
  return <DesignedEntry page={useRaumBuchenPage()} design={ENTRY_DESIGNS['raum-buchen']} />;
}

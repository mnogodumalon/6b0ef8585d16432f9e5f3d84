/**
 * entries — the plan's ENTRY pages as data (public-page-design, shape `entry`), generated from
 * plan + structure (`orchestrator/entries.py`).
 *
 * A page where a visitor makes ONE entry — feedback on the linked event's active question, a
 * registration through a workshop's door, a plain guest book — is not hand-built: its hook
 * (`@/lib/journey/pages/<Page>`) runs `usePublicEntry` with this spec, and everything the entry
 * carries besides the typed fields is decided here, never by a surface.
 */
import type { EntrySpec } from '@/lib/journey';

/** slug → the page's entry pattern. Empty when the plan has no such page. */
export const ENTRIES: Record<string, EntrySpec> = {
  "raum-buchen": {
    "entity": "buchungen",
    "fields": [
      {
        "key": "beginn",
        "required": true
      },
      {
        "key": "ende",
        "required": true
      },
      {
        "key": "mietdauer_stunden",
        "required": true
      },
      {
        "key": "vorname",
        "required": true
      },
      {
        "key": "nachname",
        "required": true
      },
      {
        "key": "verein",
        "required": false
      },
      {
        "key": "vereins_webseite",
        "required": false
      },
      {
        "key": "email",
        "required": true
      },
      {
        "key": "telefon",
        "required": true
      },
      {
        "key": "anlass",
        "required": true
      }
    ],
    "linkRef": null,
    "shownRef": "raum",
    "subject": {
      "entity": "raeume",
      "parentRef": null,
      "mode": "all",
      "conditions": [],
      "maxRecords": null,
      "title": "raumname",
      "body": [
        "groesse_qm",
        "bestuhlung",
        "letzte_reinigung",
        "hausmeister_vorname",
        "hausmeister_nachname",
        "hausmeister_telefon",
        "hausmeister_email",
        "hausverwaltung_webseite",
        "stundensatz"
      ],
      "scopedByDoor": false
    },
    "keyField": null,
    "deviceFields": [],
    "entries": null,
    "reads": {
      "raeume": [
        "stundensatz"
      ]
    },
    "systemFields": [],
    "multiRef": null,
    "parent": null,
    "children": null,
    "booking": {
      "from": "beginn",
      "to": "ende",
      "resource": "raum",
      "statusField": "buchungsstatus",
      "freeKeys": [
        "abgesagt"
      ],
      "listed": true
    },
    "slot": null,
    "previews": [
      {
        "field": "mietpreis",
        "tree": {
          "op": "mul",
          "left": {
            "kind": "field",
            "key": "mietdauer_stunden"
          },
          "right": {
            "kind": "applookup",
            "ownKey": "raum",
            "lookupKey": "stundensatz"
          }
        }
      }
    ],
    "overview": null,
    "capacity": null
  }
};

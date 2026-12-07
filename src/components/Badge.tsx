import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, type ColorToken } from '@/design';
import type { RecipeSource } from '@/types';
import type { Confidence } from '@/lib/parsing';

const SOURCE: Record<RecipeSource['type'], { label: string; fill: ColorToken; fg: ColorToken }> = {
  nyt: { label: 'NYT', fill: 'bg3', fg: 'text' }, // cream
  yt: { label: 'YouTube', fill: 'accentSoft', fg: 'bg' }, // light tomato (≈pink)
  book: { label: 'Book', fill: 'ok', fg: 'bg' }, // olive/green
  mine: { label: 'Mine', fill: 'accent', fg: 'bg' }, // tomato
  web: { label: 'Web', fill: 'lineSoft', fg: 'text' }, // muted
};

/** Source provenance pill (spec §6). Prefers source.name (e.g. "Bon Appétit",
 *  "King Arthur Baking") when set; falls back to the type label. */
export function SourceBadge({ source }: { source?: RecipeSource | null }) {
  // Recipes synced from the cloud can carry a source type this build doesn't
  // know (or no source at all). Fall back to the muted Web style rather than
  // crash the whole screen — this was "undefined is not an object (x.fill)".
  const s = (source && SOURCE[source.type]) || SOURCE.web;
  return (
    <View style={[styles.badge, { backgroundColor: colors[s.fill] }]}>
      <Text variant="sectionLabel" color={s.fg} style={styles.badgeText}>
        {source?.name ?? s.label}
      </Text>
    </View>
  );
}

export type PillTone = 'accent' | 'warn' | 'ok' | 'muted';

/** Outline pill — `modified` (accent), `exp` (warn), etc. (spec §6). */
export function Pill({ label, tone = 'accent' }: { label: string; tone?: PillTone }) {
  const c: ColorToken =
    tone === 'accent' ? 'accent' : tone === 'warn' ? 'warn' : tone === 'ok' ? 'ok' : 'textMuted';
  return (
    <View style={[styles.pill, { borderColor: colors[c] }]}>
      <Text variant="sectionLabel" color={c} style={styles.badgeText}>
        {label}
      </Text>
    </View>
  );
}

/** Inference confidence marker (spec §11 confidence flags). */
export function ConfidenceTag({ confidence }: { confidence: Confidence }) {
  if (confidence === 'extracted') return null;
  const guessed = confidence === 'guessed';
  return (
    <Text
      color={guessed ? 'warn' : 'textFaint'}
      style={styles.conf}>
      {guessed ? 'I guessed' : 'parsed'}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  badgeText: { letterSpacing: 1 },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  conf: { fontSize: 12, fontStyle: 'italic' },
});

export default SourceBadge;

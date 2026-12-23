import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect, type Href } from 'expo-router';
import { colors } from '@/design';
import { openingRoute, whenStoresReady } from '@/lib/openingRoute';

/**
 * App entry: go to the screen that fits the moment. Cook at dinner time when
 * something is planned, the shopping list during the day when it has items,
 * otherwise Recipes. The rule is in lib/openingScreen.
 *
 * Why a redirect route rather than `initialRouteName` on the tab navigator:
 * Stock is a web PWA, and on web the URL decides what renders. `/` maps to a
 * route, full stop — `initialRouteName` only sets the back-stack anchor. This
 * way the address bar and the navigator agree. A link to a specific screen
 * never passes through here, so links always win.
 *
 * Renders blank until the plan and list have loaded from this device, so the
 * first screen drawn is the right one.
 */
export default function Index() {
  const [href, setHref] = useState<Href | null>(null);
  useEffect(() => whenStoresReady(() => setHref(openingRoute())), []);
  if (!href) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return <Redirect href={href} />;
}

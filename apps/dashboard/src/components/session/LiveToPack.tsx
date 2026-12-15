'use client';

import { formatNumber } from '@/lib/format';
import { useToPack } from './SessionProvider';

/** Orders to pack, counting down as orders are packed in this session. */
export function LiveToPack({ scope, base }: { scope: 'all' | 'today'; base: number }) {
  return <>{formatNumber(useToPack(scope, base))}</>;
}

'use client';

import dynamic from 'next/dynamic';
import type { StoreMapProps } from './LeafletStoreMap';

const DynamicLeafletStoreMap = dynamic(() => import('./LeafletStoreMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 bg-neutral-100 border border-neutral-200 flex items-center justify-center text-xs text-neutral-500 font-semibold uppercase tracking-wider">
      Loading Interactive Map...
    </div>
  ),
});

export function StoreMap(props: StoreMapProps) {
  return <DynamicLeafletStoreMap {...props} />;
}

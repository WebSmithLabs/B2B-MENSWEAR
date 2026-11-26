'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function ProductAliasRedirect() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  useEffect(() => {
    if (slug) {
      router.replace(`/shop/${slug}`);
    } else {
      router.replace('/shop');
    }
  }, [slug, router]);

  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="text-xs uppercase font-bold tracking-widest text-neutral-400 animate-pulse">
        Loading Garment Details...
      </div>
    </div>
  );
}

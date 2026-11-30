'use client';

import React from 'react';
import { PolicyPageLayout } from '@/components/layout/PolicyPageLayout';
import { useStore } from '@/context/StoreContext';

export default function ReturnsPolicyPage() {
  const { siteSettings } = useStore();

  return (
    <PolicyPageLayout
      badge="AFTERSALES & REFUNDS"
      title="Returns and Refunds Policy"
      subtitle="Clear eligibility rules for garment returns, exchanges, and refund processing."
    >
      <section className="space-y-2">
        <h2 className="text-base font-black uppercase text-brand-black">1. Return Eligibility Window</h2>
        <p>
          {siteSettings.returnWindowDays != null ? (
            <>
              Eligible items may be returned within <strong>{siteSettings.returnWindowDays} days</strong> of delivery provided garments are unworn, unwashed, and retain original brand tags and packaging.
            </>
          ) : (
            <>
              Return eligibility duration is configurable by the store owner in Admin &gt; Store Pickup &amp; Info. Items must remain unworn, unwashed, and retain original brand tags and packaging.
            </>
          )}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-black uppercase text-brand-black">2. Inspection & Approval</h2>
        <p>
          All returned items undergo physical quality inspection upon receipt. Customized or altered garments are ineligible unless defective upon arrival.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-black uppercase text-brand-black">3. Refund Processing</h2>
        <p>
          {siteSettings.refundProcessingDays ? (
            <>
              Approved refunds for prepaid orders are issued back to the original payment method within{' '}
              <strong>{siteSettings.refundProcessingDays}</strong>.
            </>
          ) : (
            <>
              Approved refunds for online payments are processed back to the original payment source once return inspection is completed.
            </>
          )}
        </p>
      </section>
    </PolicyPageLayout>
  );
}

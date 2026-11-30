'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { ShieldCheck } from 'lucide-react';

interface PolicyPageLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const PolicyPageLayout: React.FC<PolicyPageLayoutProps> = ({
  badge,
  title,
  subtitle,
  children,
}) => {
  const { siteSettings } = useStore();

  return (
    <div className="bg-white min-h-screen">
      <div className="bg-neutral-900 text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-4xl mx-auto">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-2">
            {badge}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-display">
            {title}
          </h1>
          <p className="mt-3 text-sm text-neutral-300 font-light max-w-2xl">{subtitle}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-sm text-neutral-700 leading-relaxed">
        {children}

        <div className="p-5 bg-neutral-50 border border-neutral-200 text-xs space-y-1.5">
          <p className="font-bold uppercase text-brand-black flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-red" /> Business & Grievance Contact Details
          </p>
          <p>
            <strong>Legal Entity / Brand:</strong> {siteSettings.legalBusinessName || siteSettings.brandName}
          </p>
          <p>
            <strong>Registered Address:</strong>{' '}
            {siteSettings.registeredAddress || 'Pending merchant configuration in Admin > Store Pickup & Info'}
          </p>
          <p>
            <strong>Support Email:</strong>{' '}
            {siteSettings.supportEmail || 'Pending merchant configuration in Admin > Store Pickup & Info'}
          </p>
          <p>
            <strong>Support Phone:</strong>{' '}
            {siteSettings.supportPhone || 'Pending merchant configuration in Admin > Store Pickup & Info'}
          </p>
          {siteSettings.gstNumber && (
            <p>
              <strong>GSTIN:</strong> <span className="font-mono">{siteSettings.gstNumber}</span>
            </p>
          )}
          {siteSettings.businessRegistrationNumber && (
            <p>
              <strong>Business Registration:</strong>{' '}
              <span className="font-mono">{siteSettings.businessRegistrationNumber}</span>
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-neutral-200 flex flex-wrap gap-4 text-xs font-bold uppercase">
          <Link href="/shipping-policy" className="text-neutral-600 hover:text-brand-red">
            Shipping Policy
          </Link>
          <Link href="/cancellation-policy" className="text-neutral-600 hover:text-brand-red">
            Cancellation Policy
          </Link>
          <Link href="/returns-policy" className="text-neutral-600 hover:text-brand-red">
            Returns & Refunds
          </Link>
          <Link href="/privacy-policy" className="text-neutral-600 hover:text-brand-red">
            Privacy Policy
          </Link>
          <Link href="/terms" className="text-neutral-600 hover:text-brand-red">
            Terms & Conditions
          </Link>
          <Link href="/faq" className="text-neutral-600 hover:text-brand-red">
            FAQ
          </Link>
        </div>
      </div>
    </div>
  );
};

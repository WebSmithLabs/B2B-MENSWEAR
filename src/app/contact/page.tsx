'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { 
  Phone, 
  Mail, 
  MessageSquare, 
  MapPin, 
  Clock, 
  Send, 
  CheckCircle2, 
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function ContactPage() {
  const { showToast } = useStore();

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Product Inquiries');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) {
      showToast('Please fill out all required fields', 'error');
      return;
    }
    setIsSubmitted(true);
    showToast('Your message has been sent to our concierge team', 'success');
  };

  const faqs = [
    {
      q: 'How long does domestic shipping take across India?',
      a: 'Standard express delivery takes 3 to 5 business days via DTDC Air. We also provide Priority Next-Day dispatch for metro cities (Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, Kolkata).'
    },
    {
      q: 'What is your return and exchange policy?',
      a: 'We offer a 7-day hassle-free doorstep return and exchange policy on all unworn garments with original tags intact. We dispatch our courier partner to collect the parcel from your address.'
    },
    {
      q: 'How do I choose the correct size for blazers and shirts?',
      a: 'Our garments follow contemporary European tailored fit standards. You can view our detailed Size Guide on any product page with chest and shoulder measurements in both inches and centimeters.'
    },
    {
      q: 'Is Cash on Delivery (COD) supported?',
      a: 'Yes, Cash on Delivery is available across 19,000+ Indian postal PIN codes without any extra surcharge.'
    },
    {
      q: 'Do you offer custom bespoke tailoring for weddings or corporate events?',
      a: 'Yes, our bespoke styling concierge can assist with tailored bandhgalas, tuxedos, and corporate bulk orders. Contact us directly via WhatsApp VIP Concierge.'
    }
  ];

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="bg-neutral-900 text-white py-16 px-4 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-2">
            CLIENT CONCIERGE & SUPPORT
          </span>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white font-display">
            Contact B2B Mens Wear
          </h1>
          <p className="mt-3 text-sm text-neutral-300 font-light max-w-xl mx-auto">
            Our styling advisors and customer care team are available 6 days a week to ensure your sartorial journey is seamless.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
          <div className="p-6 bg-neutral-50 border border-neutral-200">
            <Phone className="w-6 h-6 text-brand-red mb-3" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-1">Direct Phone</h4>
            <p className="text-xs text-neutral-600 mb-2">Mon - Sat: 10:00 AM - 8:00 PM</p>
            <a href="tel:+919876543210" className="text-xs font-bold text-brand-black hover:text-brand-red transition-colors">
              +91 98765 43210
            </a>
          </div>

          <div className="p-6 bg-neutral-50 border border-neutral-200">
            <Mail className="w-6 h-6 text-brand-red mb-3" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-1">Email Concierge</h4>
            <p className="text-xs text-neutral-600 mb-2">Typically replies in 2 hours</p>
            <a href="mailto:concierge@b2bmenswear.com" className="text-xs font-bold text-brand-black hover:text-brand-red transition-colors">
              concierge@b2bmenswear.com
            </a>
          </div>

          <div className="p-6 bg-neutral-50 border border-neutral-200">
            <MessageSquare className="w-6 h-6 text-green-600 mb-3" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-1">WhatsApp VIP Desk</h4>
            <p className="text-xs text-neutral-600 mb-2">Instant styling advice & order status</p>
            <a 
              href="https://wa.me/919876543210?text=Hello%20B2B%20Mens%20Wear,%20I%20need%20assistance" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs font-bold text-green-600 hover:underline"
            >
              Chat on WhatsApp &rarr;
            </a>
          </div>

          <div className="p-6 bg-neutral-50 border border-neutral-200">
            <MapPin className="w-6 h-6 text-brand-red mb-3" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-1">Flagship Studio</h4>
            <p className="text-xs text-neutral-600 leading-relaxed">
              42 Luxury Fashion Blvd, Bandra West, Mumbai 400050
            </p>
          </div>
        </div>

        {/* 2-Column: Interactive Form & Map / Address Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Contact Form (7 cols) */}
          <div className="lg:col-span-7 bg-neutral-50 p-8 border border-neutral-200">
            <h3 className="text-lg font-black uppercase tracking-tight text-brand-black mb-1 border-l-3 border-brand-red pl-2">
              Send Concierge An Inquiry
            </h3>
            <p className="text-xs text-neutral-500 mb-6">
              Have questions regarding garment measurements, bespoke orders, or bulk corporate gifting? Fill out the form below.
            </p>

            {isSubmitted ? (
              <div className="p-6 bg-white border border-green-300 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
                <h4 className="text-sm font-bold uppercase text-brand-black">Message Sent Successfully</h4>
                <p className="text-xs text-neutral-600">
                  Thank you for reaching out, {name}. Our head concierge stylist will review your request and contact you at {email}.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="mt-4 btn-black py-2 px-4 text-xs font-bold uppercase"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Vikram Malhotra"
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black"
                    />
                  </div>
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vikram@example.com"
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Mobile Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black"
                    />
                  </div>
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Inquiry Topic</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black uppercase font-bold"
                    >
                      <option value="Product Inquiries">Product & Fabric Inquiries</option>
                      <option value="Order Tracking">Order Tracking & Delivery</option>
                      <option value="Exchange / Return">Exchange or Return Request</option>
                      <option value="Bespoke / Bulk">Bespoke Wedding / Corporate Bulk</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Message Details *</label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Provide details about the garment sizing, order number, or custom request..."
                    className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full btn-red py-3.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Transmit Inquiry to Concierge</span>
                </button>
              </form>
            )}
          </div>

          {/* Right Map & Hours (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Visual Store Map Preview */}
            <div className="bg-neutral-100 border border-neutral-300 overflow-hidden">
              <div className="relative aspect-video w-full bg-neutral-800">
                <iframe
                  title="B2B Mens Wear Flagship Store Location"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3771.464738419615!2d72.8335028!3d19.0560868!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7c915f02f928f%3A0xe5c840c952136e95!2sBandra%20West%2C%20Mumbai%2C%20Maharashtra!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  className="grayscale contrast-125"
                />
              </div>

              <div className="p-5 bg-white text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold uppercase text-brand-black">B2B Flagship Showroom & Atelier</h5>
                    <p className="text-neutral-600 mt-0.5">
                      42 Luxury Fashion Boulevard, Linking Road, Bandra West, Mumbai, Maharashtra 400050
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 pt-2 border-t border-neutral-100">
                  <Clock className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold uppercase text-brand-black">Showroom Visiting Hours</h5>
                    <p className="text-neutral-600 mt-0.5">
                      Monday to Saturday: 10:00 AM – 8:00 PM<br />
                      Sunday: 11:00 AM – 6:00 PM (By Private Appointment)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Callout Banner */}
            <div className="p-6 bg-brand-black text-white border border-neutral-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-green-500 block mb-1">
                  IMMEDIATE RESPONSE
                </span>
                <h4 className="text-sm font-bold uppercase text-white">Need Quick Sizing Guidance?</h4>
                <p className="text-xs text-neutral-400 mt-0.5">Connect directly with our master tailor on WhatsApp.</p>
              </div>
              <a
                href="https://wa.me/919876543210?text=Hello%20B2B%20Tailor,%20I%20need%20help%20choosing%20my%20size"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-red py-2.5 px-4 text-xs uppercase font-bold shrink-0 ml-4"
              >
                Chat &rarr;
              </a>
            </div>
          </div>
        </div>

        {/* FAQ Accordion Section */}
        <div className="mt-16 pt-12 border-t border-neutral-200">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              HELP & GUIDANCE
            </span>
            <h3 className="text-2xl font-black uppercase tracking-tight text-brand-black">
              Frequently Asked Questions
            </h3>
          </div>

          <div className="max-w-3xl mx-auto divide-y divide-neutral-200 border border-neutral-200 bg-white">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="p-4 sm:p-5">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-bold uppercase tracking-wide text-brand-black hover:text-brand-red transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 shrink-0 text-brand-red" /> : <ChevronDown className="w-4 h-4 shrink-0 text-neutral-400" />}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-xs text-neutral-600 leading-relaxed font-light animate-fade-in">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

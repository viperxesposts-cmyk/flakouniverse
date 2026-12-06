import React, { useState } from 'react';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { useFlakoStore } from '../store/useStore.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';

export const AboutPage: React.FC = () => {
  useDocumentMeta({
    title: 'About Us — FLAKO UNIVERS',
    description: 'Bangladesh’s precision luxury esports hardware brand engineered for competitive performance.',
  });
  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-12 space-y-8">
        <div>
          <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
            OUR MISSION
          </p>
          <h1 className="font-display-bitcount text-[34px] sm:text-[44px] text-[#F3F4F6] mt-1">
            ENGINEERED FOR BANGLADESH ESPORTS
          </h1>
        </div>
        <div className="p-6 sm:p-8 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-4 text-[17px] text-[#9CA3AF] leading-relaxed">
          <p>
            FLAKO UNIVERS was founded in Dhaka to eliminate the compromise between overpriced imports and unreliable local accessories. Every headset, DAC earphone, Peltier phone cooler, and Hall-effect controller in our lineup is stress-tested for South Asian humidity, marathon LAN qualifiers, and sub-20ms wireless responsiveness.
          </p>
          <p>
            Every serialized product carries our 1-Year Express Replacement Warranty with same-day dispatch across Dhaka Metro and 48-hour courier coverage to all 64 districts.
          </p>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const addToast = useFlakoStore((s) => s.addToast);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useDocumentMeta({
    title: 'Contact & Support — FLAKO UNIVERS',
    description: 'Reach FLAKO UNIVERS Dhaka customer support for warranty claims, order help, and team sponsorships.',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      if (!res.ok) throw new Error();
      addToast('Support ticket received. Our Dhaka desk will reply shortly.', 'success');
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      addToast('Failed to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
            CUSTOMER SUPPORT
          </p>
          <h1 className="font-display-bitcount text-[32px] text-[#F3F4F6]">Contact Us</h1>
          <p className="text-[#9CA3AF] text-[16px]">
            Need help with warranty verification, courier tracking, or esports team bulk orders?
          </p>
          <div className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-3 text-[15px]">
            <p><strong className="text-[#F3F4F6]">HQ:</strong> House 22, Road 11, Banani, Dhaka 1213</p>
            <p><strong className="text-[#F3F4F6]">Hours:</strong> Sat–Thu, 10:00 AM – 8:00 PM BST</p>
            <p><strong className="text-[#F3F4F6]">Email:</strong> support@flakounivers.com</p>
          </div>
        </div>
        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (01XXXXXXXXX)"
              className="h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
            />
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
            />
          </div>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your inquiry or Order ID..."
            className="w-full p-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
          />
          <button
            type="submit"
            disabled={sending}
            className="h-11 px-6 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold"
          >
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </main>
      <StoreFooter />
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  useDocumentMeta({
    title: 'FAQs — FLAKO UNIVERS',
    description: 'Answers about delivery times in Bangladesh, 1-year warranty, and bKash/COD payments.',
  });
  const faqs = [
    {
      q: 'How fast is delivery across Bangladesh?',
      a: 'Inside Dhaka Metro orders arrive within 24 hours. Outside Dhaka (Chattogram, Sylhet, Rajshahi, Khulna & all 64 districts) deliveries arrive in 48–72 hours. Orders over ৳3,000 qualify for Free Express Shipping.',
    },
    {
      q: 'How does the 1-Year Express Replacement Warranty work?',
      a: 'If any hardware develops a manufacturing defect within 12 months, verify your SKU & Order ID with support for rapid unit replacement—zero prolonged repair waits.',
    },
    {
      q: 'Does CryoCore X27 work with phones that lack MagSafe?',
      a: 'Yes. CryoCore X27 ships with both magnetic alignment rings and a spring-tension universal clip supporting 68mm–92mm smartphones.',
    },
    {
      q: 'Which payment methods are accepted?',
      a: 'We support Cash on Delivery nationwide, bKash, and VISA / Mastercard.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 space-y-6">
        <h1 className="font-display-bitcount text-[34px] text-[#F3F4F6]">
          Frequently Asked Questions
        </h1>
        <div className="space-y-3">
          {faqs.map((item, idx) => (
            <div key={idx} className="rounded-[8px] bg-[#13151A] border border-[#262A34] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-[#F3F4F6]"
              >
                <span>{item.q}</span>
                <MaterialIcon name={openIdx === idx ? 'expand_less' : 'expand_more'} size={20} />
              </button>
              {openIdx === idx && (
                <p className="px-5 pb-4 text-[15px] text-[#9CA3AF] border-t border-[#262A34]/60 pt-3">
                  {item.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </main>
      <StoreFooter />
    </div>
  );
};

export const PolicyPage: React.FC<{ title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }> = ({
  title,
  subtitle,
  sections,
}) => {
  useDocumentMeta({
    title: `${title} — FLAKO UNIVERS`,
    description: subtitle,
  });
  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 space-y-6">
        <div>
          <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
            POLICY &amp; COMPLIANCE
          </p>
          <h1 className="font-display-bitcount text-[34px] text-[#F3F4F6] mt-1">{title}</h1>
          <p className="text-[#9CA3AF] mt-1">{subtitle}</p>
        </div>
        <div className="space-y-4">
          {sections.map((sec) => (
            <section key={sec.heading} className="p-6 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-2">
              <h2 className="font-headline-ops text-[16px] text-[#F3F4F6]">{sec.heading}</h2>
              <p className="text-[15px] text-[#9CA3AF] leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </main>
      <StoreFooter />
    </div>
  );
};

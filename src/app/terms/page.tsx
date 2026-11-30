import React from 'react';
import LegalPage from '@/components/LegalPage';

const sections = [
  { id: 'acceptance', heading: '1. Acceptance of terms', body: ['By creating an account or booking a service on BookNest you agree to these Terms. If you do not agree, please do not use the platform.', 'BookNest is a marketplace that connects customers with independent service providers. We are not the provider of the services themselves.'] },
  { id: 'accounts', heading: '2. Accounts and roles', body: ['You must provide accurate information when registering and keep your credentials secure. Accounts are created as Customer or Service Provider; Administrator accounts are issued by BookNest only.', 'Provider accounts are reviewed before their services become bookable. We may suspend accounts that violate these Terms.'] },
  { id: 'bookings', heading: '3. Bookings and double-booking', body: ['A booking request reserves the selected time with the selected provider. A time slot can only be held by one customer at a time, and slots are released when a booking is cancelled or rejected.', 'Providers may accept or reject requests. You are not charged until a provider confirms.'] },
  { id: 'cancellations', heading: '4. Cancellations and refunds', body: ['Customers may cancel free of charge up to 24 hours before the appointment. Later cancellations may be subject to the provider’s policy. Refunds are issued to the original payment method.'] },
  { id: 'reviews', heading: '5. Reviews', body: ['Only customers with a completed booking may review a service. Reviews must be honest, respectful and relate to your own experience. We may remove reviews that break these rules.'] },
  { id: 'conduct', heading: '6. Acceptable use', body: ['You agree not to misuse the platform, attempt to bypass booking rules, harass other users, or use BookNest for unlawful purposes.'] },
  { id: 'liability', heading: '7. Liability', body: ['Providers are independent and solely responsible for the services they deliver. To the extent permitted by law, BookNest is not liable for indirect or consequential losses arising from your use of the platform.'] },
  { id: 'changes', heading: '8. Changes to these terms', body: ['We may update these Terms from time to time. Material changes will be announced in the app. Continued use after changes means you accept the updated Terms.'] },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="November 1, 2026"
      intro="These Terms of Service explain the rules for using BookNest. Please read them carefully."
      sections={sections}
      other={{ href: '/privacy', label: 'Privacy Policy' }}
    />
  );
}

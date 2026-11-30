import React from 'react';
import LegalPage from '@/components/LegalPage';

const sections = [
  { id: 'collect', heading: '1. Information we collect', body: ['Account details (name, email, role), booking details (service, provider, date, time, notes), payment status, and device information such as IP address used for security and audit logging.'] },
  { id: 'use', heading: '2. How we use information', body: ['To create and manage your account, process and display bookings, prevent double-booking and fraud, send confirmations and reminders, and improve the platform.'] },
  { id: 'sharing', heading: '3. Sharing', body: ['When you book, your name, email and notes are shared with the selected provider. We do not sell your personal information. Service vendors that help us operate BookNest process data only on our instructions.'] },
  { id: 'retention', heading: '4. Retention', body: ['We keep booking records for as long as needed to provide the service and meet legal obligations. Audit log entries are retained for security and dispute resolution.'] },
  { id: 'rights', heading: '5. Your choices and rights', body: ['You can update your profile at any time from your dashboard. Depending on where you live, you may request access to, correction of, or deletion of your data by contacting us.'] },
  { id: 'cookies', heading: '6. Cookies', body: ['We use essential cookies to keep you signed in and remember preferences. We do not use advertising cookies.'] },
  { id: 'security', heading: '7. Security', body: ['We use industry-standard safeguards to protect your information. No system is perfectly secure, so please use a strong, unique password.'] },
  { id: 'contact', heading: '8. Contact', body: ['For privacy questions or requests, email privacy@booknest.app.'] },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="November 1, 2026"
      intro="Your privacy matters. This policy describes what BookNest collects, why, and the choices you have."
      sections={sections}
      other={{ href: '/terms', label: 'Terms of Service' }}
    />
  );
}

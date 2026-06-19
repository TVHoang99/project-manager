'use client';

import * as React from 'react';
import {NextIntlClientProvider} from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import ja from '@/messages/ja.json';

const messages: Record<string, any> = {en, vi, ja};

export function Providers({children}: {children: React.ReactNode}) {
  const [locale, setLocale] = React.useState('en');

  React.useEffect(() => {
    const saved = document.cookie
      .split('; ')
      .find(row => row.startsWith('locale='))
      ?.split('=')[1] || 'en';
    setLocale(saved);
  }, []);

  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {children}
    </NextIntlClientProvider>
  );
}

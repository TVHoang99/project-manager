'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';

export default function NotFound() {
  const t = useTranslations();

  return (
    <div className="flex h-full flex-col items-center justify-center">
      <div className="text-center">
        <p className="text-8xl font-bold text-indigo-600 dark:text-indigo-400">404</p>
        <h1 className="mt-4 text-2xl font-bold text-gray-900 dark:text-gray-100">{t('404.title')}</h1>
        <p className="mt-2 text-gray-500 dark:text-gray-400">{t('404.description')}</p>
        <Link href="/dashboard">
          <Button className="mt-6">{t('404.backToDashboard')}</Button>
        </Link>
      </div>
    </div>
  );
}

'use client';

import * as React from 'react';
import {Button} from '@/components/ui/button';

const languages = [
  {code: 'en', label: 'English', flag: 'US'},
  {code: 'vi', label: 'Tiếng Việt', flag: 'VN'},
  {code: 'ja', label: '日本語', flag: 'JP'},
];

function FlagImg({countryCode, alt}: {countryCode: string; alt: string}) {
  const [error, setError] = React.useState(false);

  if (error) {
    return <span className="text-xs font-bold uppercase">{alt}</span>;
  }

  return (
    <img
      src={`https://flagsapi.com/${countryCode}/flat/24.png`}
      alt={alt}
      width={24}
      height={16}
      style={{width: 24, height: 16, objectFit: 'cover', display: 'block'}}
      onError={() => setError(true)}
    />
  );
}

export function LanguageSwitcher() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [currentLocale, setCurrentLocale] = React.useState('en');

  React.useEffect(() => {
    const saved = document.cookie
      .split('; ')
      .find(row => row.startsWith('locale='))
      ?.split('=')[1] || 'en';
    setCurrentLocale(saved);
  }, []);

  const switchLanguage = (locale: string) => {
    document.cookie = `locale=${locale};path=/;max-age=31536000`;
    setCurrentLocale(locale);
    setIsOpen(false);
    window.location.reload();
  };

  const currentLang = languages.find(l => l.code === currentLocale);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="h-8 w-8"
      >
        <FlagImg countryCode={currentLang?.flag || 'US'} alt={currentLang?.code || 'en'} />
      </Button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-8 z-50 w-48 rounded-md border bg-white py-1 shadow-lg dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => switchLanguage(lang.code)}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-sm transition-colors ${
                  currentLocale === lang.code
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300'
                    : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                <FlagImg countryCode={lang.flag} alt={lang.code} />
                <span>{lang.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import * as React from 'react';
import { Search, Bell, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthStore } from '@/stores/authStore';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTranslations } from 'next-intl';

interface HeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function Header({ title, action }: HeaderProps) {
  const t = useTranslations();
  const { user } = useAuthStore();

  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6 shadow-sm dark:bg-gray-900 dark:border-gray-800 dark:shadow-lg">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-semibold dark:text-white">{title}</h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="search"
            placeholder={t('common.search')}
            className="w-64 pl-9 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
          />
        </div>

        <LanguageSwitcher />

        <ThemeToggle />

        <Button variant="ghost" size="icon">
          <Bell className="h-5 w-5 dark:text-gray-300" />
        </Button>

        {action}

        {user && (
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.avatar || undefined} />
            <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        )}
      </div>
    </header>
  );
}

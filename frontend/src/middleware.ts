import createMiddleware from 'next-intl/middleware';
import {locales, defaultLocale} from './i18n/request';

export default createMiddleware({
  locales,
  defaultLocale,
  localeDetection: false
});

export const config = {
  matcher: ['/', '/(en|vi|ja)/:path*']
};

import { DOCUMENT } from '@angular/common';

import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';

import { provideRouter } from '@angular/router';

import {
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';

import {
  provideTranslateService,
  TranslateService,
} from '@ngx-translate/core';

import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { tap } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    provideRouter(routes),

    provideHttpClient(
      withInterceptors([authInterceptor])
    ),

    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: '/i18n/',
        suffix: '.json',
        failOnError: true,
      }),
      fallbackLang: 'en',
    }),

    provideAppInitializer(() => {
      const translate = inject(TranslateService);
      const document = inject(DOCUMENT);

      let language: 'en' | 'ar' = 'en';

      try {
        const savedLanguage =
          document.defaultView?.localStorage.getItem('storm_language');

        if (savedLanguage === 'ar') {
          language = 'ar';
        }
      } catch {
        language = 'en';
      }

      translate.addLangs(['en', 'ar']);

      return translate.use(language).pipe(
        tap(() => {
          document.documentElement.lang = language;
          document.documentElement.dir =
            language === 'ar' ? 'rtl' : 'ltr';
        })
      );
    }),
  ],
};

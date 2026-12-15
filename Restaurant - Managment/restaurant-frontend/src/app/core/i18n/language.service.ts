import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Language = 'en' | 'ar';

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly translate = inject(TranslateService);

  readonly currentLanguage = computed<Language>(() =>
    this.translate.currentLang() === 'ar' ? 'ar' : 'en'
  );

  toggleLanguage(): void {
    const nextLanguage: Language =
      this.currentLanguage() === 'en' ? 'ar' : 'en';

    this.setLanguage(nextLanguage);
  }

  setLanguage(language: Language): void {
    this.translate.use(language).subscribe({
      next: () => {
        const root = this.document.documentElement;

        root.lang = language;
        root.dir = language === 'ar' ? 'rtl' : 'ltr';

        try {
          this.document.defaultView?.localStorage.setItem(
            'storm_language',
            language
          );
        } catch {
          // Language switching remains available without browser storage.
        }
      },

      error: error => {
        console.error('Failed to change application language:', error);
      },
    });
  }
}

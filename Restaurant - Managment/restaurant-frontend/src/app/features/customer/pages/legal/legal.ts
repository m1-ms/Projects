import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';

import { API_CONFIG } from '../../../../core/api.config';
import { LanguageService } from '../../../../core/i18n/language.service';

interface LegalPage {
  title: string;
  sections: { heading: string; text: string }[];
}

@Component({
  selector: 'app-legal',
  template: `
    <section class="legal">
      @if (page(); as content) {
        <h1>{{ content.title }}</h1>
        @for (section of content.sections; track $index) {
          <h2>{{ section.heading }}</h2>
          <p>{{ section.text }}</p>
        }
      }
      @if (error()) {
        <p>{{ error() }}</p>
      }
    </section>
  `,
  styles: `
    .legal { max-width: 760px; margin: 0 auto; padding: 60px 24px; line-height: 1.8; }
    h1 { margin-bottom: 30px; }
    h2 { margin: 24px 0 8px; font-size: 20px; }
  `,
})
export class Legal {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly languageService = inject(LanguageService);

  readonly page = signal<LegalPage | null>(null);
  readonly error = signal('');

  constructor() {
    const url = `${API_CONFIG.baseUrl}/legal/${this.route.snapshot.data['type']}`;

    toObservable(this.languageService.currentLanguage)
      .pipe(
        switchMap(() => {
          this.error.set('');

          return this.http.get<{ data: LegalPage }>(url).pipe(
            catchError(response => {
              this.error.set(response.error?.message || 'Unable to load this page.');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(response => this.page.set(response?.data ?? null));
  }
}
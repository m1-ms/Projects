import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, Subscription } from 'rxjs';

import { ContactService, ContactInfo } from '../../../../core/services/contact.service';
import { NotificationService } from '../../../../core/services/notification';

@Component({
  selector: 'app-contacts',
  imports: [FormsModule, DatePipe],
  templateUrl: './contacts.html',
  styleUrl: './contacts.scss',
})
export class Contacts implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly contactService = inject(ContactService);
  private readonly notificationService = inject(NotificationService);

  // Add and edit form.
  showForm = false;
  saving = false;
  editingId: number | null = null;
  formError = '';
  form = { name: '', email: '', subject: '', message: '' };

  openForm(message?: ContactInfo): void {
    this.editingId = message?.id ?? null;
    this.form = {
      name: message?.name ?? '',
      email: message?.email ?? '',
      subject: message?.subject ?? '',
      message: message?.message ?? '',
    };
    this.formError = '';
    this.showForm = true;
  }

  saveMessage(): void {
    if (this.saving) {
      return;
    }

    this.saving = true;
    this.formError = '';

    const request =
      this.editingId === null
        ? this.contactService.sendMessage(this.form)
        : this.contactService.updateMessage(this.editingId, this.form);

    request
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: response => {
          this.showForm = false;
          this.notificationService.success(response.message);
          this.loadMessages();
        },
        error: (error: HttpErrorResponse) => {
          const fields = error.error?.errors;
          this.formError = fields
            ? Object.values(fields).join(' ')
            : error.error?.message || 'Unable to save the message.';
        },
      });
  }

  messages: ContactInfo[] = [];

  selectedMessage: ContactInfo | null = null;
  showDetailsModal = false;

  searchTerm = '';

  loading = false;
  detailsLoading = false;

  errorMessage = '';
  detailsErrorMessage = '';

  deletingMessageId: number | null = null;

  page = 1;
  pageSize = 10;
  totalElements = 0;
  totalPages = 0;

  ngOnInit(): void {
    this.loadMessages();
  }

  get totalMessages(): number {
    return this.totalElements;
  }

  get currentPageMessages(): number {
    return this.messages.length;
  }

  // Searching is done by the backend.
  get filteredMessages(): ContactInfo[] {
    return this.messages;
  }

  private messagesRequest?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  onSearchChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadMessages(1), 350);
  }

  loadMessages(page = this.page): void {
    this.messagesRequest?.unsubscribe();
    this.loading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.messagesRequest = this.contactService
      .getMessages(page, this.pageSize, this.searchTerm.trim())
      .pipe(finalize(() => this.cdr.markForCheck()))
      .subscribe({
        next: (response) => {
          this.loading = false;

          if (!response.success || !response.data) {
            this.messages = [];
            this.errorMessage = response.message || 'Unable to load contact messages.';
            return;
          }

          this.messages = response.data.content ?? [];
          this.page = response.data.page;
          this.totalElements = response.data.totalElements;
          this.totalPages = response.data.totalPages;
        },
        error: (error: HttpErrorResponse) => {
          this.loading = false;
          this.messages = [];

          if (error.status === 401 || error.status === 403) {
            this.errorMessage = error.error?.message || 'You are not authorized to view contact messages.';
          } else if (error.status === 0) {
            this.errorMessage = 'Unable to connect to the server. Please try again.';
          } else {
            this.errorMessage =
              error.error?.message || 'Something went wrong while loading messages.';
          }
        },
      });
  }

  openMessage(message: ContactInfo): void {
    this.selectedMessage = message;
    this.showDetailsModal = true;
    this.detailsLoading = true;
    this.detailsErrorMessage = '';

    this.contactService
      .getMessageById(message.id)
      .pipe(finalize(() => this.cdr.markForCheck()))
      .subscribe({
        next: (response) => {
          this.detailsLoading = false;

          if (!response.success || !response.data) {
            this.detailsErrorMessage = response.message || 'Unable to load message details.';
            return;
          }

          this.selectedMessage = response.data;
        },
        error: (error: HttpErrorResponse) => {
          this.detailsLoading = false;
          this.detailsErrorMessage = error.error?.message || 'Unable to load message details.';
        },
      });
  }

  closeModal(): void {
    this.showDetailsModal = false;
    this.selectedMessage = null;
    this.detailsErrorMessage = '';
  }

  deleteMessage(message: ContactInfo): void {
    const confirmed = confirm(`Are you sure you want to delete the message from ${message.name}?`);

    if (!confirmed || this.deletingMessageId !== null) {
      return;
    }

    this.deletingMessageId = message.id;
    this.errorMessage = '';

    this.contactService
      .deleteMessage(message.id)
      .pipe(finalize(() => this.cdr.markForCheck()))
      .subscribe({
        next: (response) => {
          this.deletingMessageId = null;

          if (!response.success) {
            this.errorMessage = response.message || 'Unable to delete this message.';
            return;
          }

          if (this.selectedMessage?.id === message.id) {
            this.closeModal();
          }

          const shouldGoToPreviousPage = this.messages.length === 1 && this.page > 1;

          this.loadMessages(shouldGoToPreviousPage ? this.page - 1 : this.page);
        },
        error: (error: HttpErrorResponse) => {
          this.deletingMessageId = null;
          this.errorMessage =
            error.error?.message || 'Something went wrong while deleting the message.';
        },
      });
  }

  previousPage(): void {
    if (this.page > 1 && !this.loading) {
      this.loadMessages(this.page - 1);
    }
  }

  nextPage(): void {
    if (this.page < this.totalPages && !this.loading) {
      this.loadMessages(this.page + 1);
    }
  }
}

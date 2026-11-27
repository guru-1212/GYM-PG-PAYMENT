import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, ProfileUpdateError } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { digitsOnly, normalizeOwnerPhone } from '../../core/utils/phone-auth.util';
import { ModalComponent } from '../../shared/modal.component';

interface Change {
  from: string;
  to: string;
}

/** What the owner is asked to confirm; exactly these values are saved. */
interface PendingSave {
  name: string;
  phone: string;
  nameChange: Change | null;
  mobileChange: Change | null;
}

/** Stored digits (e.g. 919876543210) → what the owner types in the mobile box. */
function toMobileInput(stored: string | undefined): string {
  const d = digitsOnly(stored ?? '');
  if (!d) return '';
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : `+${d}`;
}

/** Spaced for easy checking, e.g. +91 98765 43210. */
function formatMobile(value: string | undefined): string {
  const d = digitsOnly(value ?? '');
  if (!d) return '—';
  const indian = /^91(\d{5})(\d{5})$/.exec(d);
  return indian ? `+91 ${indian[1]} ${indian[2]}` : `+${d}`;
}

/**
 * Catches extra or missing digits: Indian numbers must be 10 digits starting
 * 6-9, and any other country code must be typed with an explicit "+".
 */
function isPlausibleMobile(typed: string, normalized: string): boolean {
  if (normalized.startsWith('+91')) return /^\+91[6-9]\d{9}$/.test(normalized);
  return typed.startsWith('+');
}

@Component({
  selector: 'app-owner-profile-page',
  standalone: true,
  imports: [ModalComponent],
  templateUrl: './owner-profile-page.component.html',
})
export class OwnerProfilePageComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly profile = this.auth.profile;
  readonly name = signal(this.profile()?.name ?? '');
  readonly mobile = signal(toMobileInput(this.profile()?.phone));
  readonly password = signal('');
  readonly busy = signal(false);
  /** Set while the confirmation popup is open. */
  readonly pending = signal<PendingSave | null>(null);

  /** True once the typed number differs from the saved one; the password box then appears. */
  readonly mobileChanged = computed(() => {
    const typed = digitsOnly(normalizeOwnerPhone(this.mobile()) ?? this.mobile());
    return typed !== digitsOnly(this.profile()?.phone ?? '');
  });

  /** Save button: validate, then ask the owner to confirm. Nothing is written yet. */
  review(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    const name = this.name().trim();
    const phone = this.mobile().trim();
    const oldName = this.profile()?.name ?? '';
    if (!name) {
      this.toast.error('Enter your name.');
      return;
    }

    let mobileChange: Change | null = null;
    if (this.mobileChanged()) {
      const normalized = normalizeOwnerPhone(phone);
      if (!normalized || !isPlausibleMobile(phone, normalized)) {
        this.toast.error('Enter a valid 10-digit mobile number.');
        return;
      }
      if (!this.password()) {
        this.toast.error('Enter your current password to change the mobile number.');
        return;
      }
      mobileChange = { from: formatMobile(this.profile()?.phone), to: formatMobile(normalized) };
    }

    const nameChange = name === oldName ? null : { from: oldName || '—', to: name };
    if (!nameChange && !mobileChange) {
      this.toast.error('There are no changes to save.');
      return;
    }
    this.pending.set({ name, phone, nameChange, mobileChange });
  }

  cancelConfirm(): void {
    if (this.busy()) return;
    this.pending.set(null);
  }

  /** Confirm button. A changed mobile number ends the session so the owner signs in with it. */
  async confirmSave(): Promise<void> {
    const change = this.pending();
    if (!change || this.busy()) return;
    this.busy.set(true);

    let result: { phoneChanged: boolean; oldPhoneStillLinked: boolean };
    try {
      result = await this.auth.updateOwnerProfile({
        name: change.name,
        phone: change.phone,
        password: this.password(),
      });
    } catch (e: unknown) {
      this.toast.error(e instanceof ProfileUpdateError ? e.message : 'Could not save the profile. Please try again.');
      this.pending.set(null);
      this.busy.set(false);
      return;
    }

    this.pending.set(null);
    this.password.set('');
    if (!result.phoneChanged) {
      this.toast.success('Profile saved.');
      this.busy.set(false);
      return;
    }

    if (result.oldPhoneStillLinked) {
      this.toast.error('Mobile changed, but the old number could not be removed from sign-in. Contact admin.', 10000);
    }
    this.toast.success(
      `Mobile number changed. Log in with ${change.mobileChange?.to ?? 'the new number'} and your same password.`,
      10000,
    );
    await this.auth.signOut();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}

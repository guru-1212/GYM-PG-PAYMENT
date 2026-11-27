import { Component, computed, inject, signal } from '@angular/core';
import { AuthService, ProfileUpdateError } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { digitsOnly, normalizeOwnerPhone } from '../../core/utils/phone-auth.util';

/** Stored digits (e.g. 919876543210) → what the owner types in the mobile box. */
function toMobileInput(stored: string | undefined): string {
  const d = digitsOnly(stored ?? '');
  if (!d) return '';
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : `+${d}`;
}

@Component({
  selector: 'app-owner-profile-page',
  standalone: true,
  templateUrl: './owner-profile-page.component.html',
})
export class OwnerProfilePageComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly profile = this.auth.profile;
  readonly name = signal(this.profile()?.name ?? '');
  readonly mobile = signal(toMobileInput(this.profile()?.phone));
  readonly password = signal('');
  readonly busy = signal(false);

  /** True once the typed number differs from the saved one; the password box then appears. */
  readonly mobileChanged = computed(() => {
    const typed = digitsOnly(normalizeOwnerPhone(this.mobile()) ?? this.mobile());
    return typed !== digitsOnly(this.profile()?.phone ?? '');
  });

  async save(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const result = await this.auth.updateOwnerProfile({
        name: this.name(),
        phone: this.mobile(),
        password: this.password(),
      });
      this.password.set('');
      if (result.oldPhoneStillLinked) {
        this.toast.error('Saved, but the old number could not be removed from sign-in. Contact admin.', 8000);
      } else {
        this.toast.success(
          result.phoneChanged
            ? 'Saved. Next time, log in with the new mobile number and the same password.'
            : 'Profile saved.',
          6000,
        );
      }
    } catch (e: unknown) {
      this.toast.error(e instanceof ProfileUpdateError ? e.message : 'Could not save the profile. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }
}

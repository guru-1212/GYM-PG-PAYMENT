import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { claimProfileIntro } from '../core/utils/profile-intro.util';
import { ModalComponent } from './modal.component';

/** One-time announcement that guides an owner to the "My Profile" page. */
@Component({
  selector: 'app-profile-intro',
  standalone: true,
  imports: [ModalComponent],
  template: `
    <app-modal [open]="open()" title="New: My Profile" (closed)="close()">
      <p class="text-sm text-slate-700 dark:text-slate-300">
        You can now change your name and login mobile number yourself.
      </p>
      <ol class="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
        <li>Open <strong>My Profile</strong>.</li>
        <li>Change your details and press <strong>Save</strong>.</li>
        <li>Check them and confirm.</li>
      </ol>
      <p class="mt-3 text-xs text-slate-500 dark:text-slate-400">
        You can open it later from the left menu on a computer, or the round letter icon at the top on a phone.
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          (click)="close()"
        >
          Later
        </button>
        <button type="button" class="saas-btn-primary px-4 py-2 text-sm" (click)="goToProfile()">
          Take me there
        </button>
      </div>
    </app-modal>
  `,
})
export class ProfileIntroComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly open = signal(false);

  ngOnInit(): void {
    // The owner route guards have loaded the profile before the shell is created.
    const profile = this.auth.profile();
    if (profile?.role === 'owner' && claimProfileIntro(profile.ownerId)) {
      this.open.set(true);
    }
  }

  close(): void {
    this.open.set(false);
  }

  goToProfile(): void {
    this.close();
    void this.router.navigateByUrl('/profile');
  }
}

# How an owner changes their login mobile number

Applies to OurPGTracker (`ourpgtracker.in`). Available since commit `cfc2bc5`.

## Before you start

- You must be an **owner** with an approved account and an active plan. Supervisors do not have this page.
- Know your **current password**. If you forgot it, use **Forgot password** with your current number first.
- The new number must not be registered to another account.

## Steps

1. Close and reopen the site or app so the latest version loads.
2. Log in with your **current mobile number** and password.
3. Open **My Profile**:
   - Computer: left menu, above **Sign out**.
   - Phone: the round letter icon at the top right.
4. Enter the **new mobile number** (10 digits; other countries start with `+` and the country code).
5. Enter your **current password** and press **Save**.
6. Check the old and new numbers in the confirmation popup. Press **Go back** to correct a mistake.
7. Press **Confirm and log out**.
8. Log in with the **new number** and the **same password**.

Your password, members, payments, rooms and plan stay the same. The old number no longer works for login.

Changing only the name uses the same page and does not log you out.

## Messages and what to do

| Message | What to do |
|---|---|
| Enter a valid 10-digit mobile number. | Check for a missing or extra digit. |
| Enter your current password to change the mobile number. | Fill in the password box. |
| There are no changes to save. | The name and number are the same as before. |
| Wrong password. | Enter the current password again. |
| Too many attempts. Please wait and try again. | Wait a few minutes. |
| This mobile number is already registered to another account. | Use another number, or ask the admin to check that account. |
| Could not save the profile. Please try again. | Check the internet connection and the account status, then retry. |
| Mobile changed, but the old number could not be removed from sign-in. | The new number works. Contact the admin about the old one. |

## If the owner cannot log in (admin, Firebase Console)

Use project `gym-pg-saas`, Firestore Database. Write numbers as `91` + 10 digits, without `+` or spaces.

1. Open `ownerPhoneLoginAliases/91<old number>` and copy the `email` value exactly.
2. In the same collection, add document `91<new number>` with a string field `email` set to that value. If this document already exists, stop: the number is already registered.
3. In `owners`, find the owner and change `phone` to `91<new number>`.
4. Log in with the new number and the same password.
5. Only after that works, delete `ownerPhoneLoginAliases/91<old number>`.

Do not change the email value, do not delete the user in Authentication, and do not sign up again.

In Authentication > Users, if this user also has a **phone** sign-in method, it should be removed with the Firebase Admin SDK (`phoneNumber: null`). Do not set the new number there: it breaks the OTP password reset.

## How it works (developers)

- Mobile login reads `ownerPhoneLoginAliases/{digits}` to get the account email, then signs in with email and password.
- `AuthService.updateOwnerProfile` creates the new record, deletes the old one and updates `owners/{uid}` in one transaction, then removes any phone sign-in method.
- `firestore.rules` lets an approved owner change only their own `name` and `phone`, and delete only a login record that points to their own account.
- Business data is linked to the owner ID, not the mobile number.

Files: `src/app/pages/owner-profile/`, `src/app/core/services/auth.service.ts`, `src/app/shared/profile-intro.component.ts`, `firestore.rules`.

## Publishing code changes

Run from the repository root.

1. `git pull origin master`
2. `cd gym-pg-saas`, then `npm run build` (run `npm ci` first on a new computer). Continue only if the build passes.
3. If `firestore.rules` changed, compare it with the rules in the Firebase Console, then publish it **before** pushing:
   `npx firebase-tools deploy --only firestore:rules --project gym-pg-saas`
4. `git status`, then `git add <the files you changed>`
5. `git commit -m "Short title" -m "What changed and any steps users need"`
6. `git push origin master`

A push to `master` deploys to production on Vercel. Check that the deployment succeeded, then test on the live site.

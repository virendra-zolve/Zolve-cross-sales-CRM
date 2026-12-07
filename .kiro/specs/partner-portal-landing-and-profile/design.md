# Design Document: Partner Portal Landing and Profile

## Overview

The internal "Partner Portal" top-bar button opens the external partner experience: the landing page ported from `demo/partner-portal`, with sign up and login modals. Sign up creates a Draft `Partner` owned by a BDE or the Manager. After phone-OTP login, a partner who is not approved completes a business profile in `PartnerPortal` (`mode="public"`). Submitting the profile moves the Draft to Pending Manager (or Pending Head when there is no manager). On final approval a partner code is generated and the portal unlocks.

Real OTP delivery, authentication and backend storage are out of scope. The view switch is app state only. Notation: TypeScript (React + Vite + Tailwind).

## Architecture

```mermaid
graph TD
    APP["App.tsx<br/>partners, accounts, session"]
    PUB[PartnerPublicPortal]
    LAND[PartnerLanding]
    AUTH["PartnerAuthModals<br/>SignupModal / LoginModal"]
    PP["PartnerPortal mode=public"]
    FORM[PartnerProfileForm]
    STAT[PartnerProfileStatus]
    LIB["partnerProfile.ts<br/>validation, build, code"]
    PM[Partner Management]

    APP --> PUB
    PUB -- no account --> LAND
    LAND --> AUTH
    PUB -- account --> PP
    PP -- profileContent --> FORM
    PP -- profileContent --> STAT
    FORM --> LIB
    AUTH --> LIB
    LIB --> APP
    APP --> PM
```

### Flow

```mermaid
sequenceDiagram
    participant V as Partner
    participant P as PartnerPublicPortal
    participant A as App.tsx
    participant M as Manager / Head

    V->>P: Sign up (phone verified by OTP)
    P->>A: onSignup(account)
    A->>A: buildDraftFromSignup, owner = matching BDE or Manager (Checker 1)
    V->>P: Login (phone + OTP)
    P->>A: onLogin(phone)
    V->>P: Complete profile (3 steps) and submit
    P->>A: onSubmitProfile(values)
    A->>A: buildPartnerFromProfile updates the Draft, Pending Manager or Pending Head
    A-->>M: awaiting approval
    M->>A: final approval
    A->>A: partnerCode = generatePartnerCode(partners), status Active
    A-->>P: portal unlocked
```

## Components and Interfaces

All under `src/components/partner-portal/`:

| File | Role |
|---|---|
| `PartnerPublicPortal.tsx` | Entry. Landing when there is no account, otherwise `PartnerPortal` with `profileContent`. |
| `PartnerLanding.tsx` | Landing page ported from the demo. |
| `PartnerAuthModals.tsx` | `SignupModal` and `LoginModal`, both using phone OTP. |
| `PartnerProfileForm.tsx` | "Complete your profile" form, 3 steps, with a rejection banner. |
| `PartnerProfileStatus.tsx` | Read-only profile with the verification tracker. |
| `partnerProfile.ts` | Types, validation, `buildDraftFromSignup`, `buildPartnerFromProfile`, `generatePartnerCode`, `findBdeByCode`. |
| `zolve-partner.css` | Demo CSS scoped under `.zpp`. |

`PartnerPortal.tsx` takes `mode`, `lockedPartnerId`, `profileContent` and `onLogout`. In public mode it shows a Profile entry first in the left pane, hides the partner selector, and shows Locked_Sections until the partner is Active.

```typescript
interface PartnerPublicPortalProps {
  partners: Partner[];
  leads: StudentLead[];
  account: PartnerAccount | null;
  onSignup(account: PartnerAccount): void;
  onLogin(phone: string): string | undefined; // error message when no account
  onLogout(): void;
  onSubmitProfile(values: ProfileValues): void;
  onUploadLeads(leads: StudentLead[]): void;
  onSelectLead(lead: StudentLead): void;
  onExitToInternal(): void;
}
```

## Data Models

```typescript
interface PartnerAccount {
  phone: string;          // verified mobile number, the login identity
  email: string; name: string;
  designation?: string; company?: string; website?: string;
  referral?: string; heardAbout?: string;
  partnerId?: string;     // the Draft or submitted Partner
}
```

`ProfileValues` holds the profile form fields: business and owner details, partner country, user type, partner type and scale, office type, bank details, contacts, registered and operating address, country potential and documents. `Partner` carries `partnerCountry`, `partnerUserType`, `partnerScale`, `bankDetails`, `contacts`, `website`, `heardAbout`, `referralCode`, and `draftCreatedBy`.

## Behavior

1. **Sign up.** Phone must be OTP-verified before submit. `buildDraftFromSignup` creates a `Draft` with `sourceCode = 'PARTNER_SELF_SIGNUP'`. A referral code matching a BDE (`findBdeByCode`) puts the Draft under that BDE and its manager. Otherwise the Draft sits under Checker 1 (the Manager). The owner is never shown to the partner.
2. **Login.** Phone plus OTP. An unknown number gets "sign up first".
3. **Not approved.** Left pane shows Profile, Dashboard, My Leads, Performance. The last three are locked until Active.
4. **Submit.** `buildPartnerFromProfile(values, account, id, now, base)` updates the Draft. Status is `Pending Manager` when `base.managerId` is set, else `Pending Head`. Code, BDE and manager are unchanged and the code stays empty.
5. **Approval.** Final approval sets `Active` and `partnerCode = generatePartnerCode(partners)` (`PART_#####`, one above the highest existing suffix).
6. **Rejection.** A `Rejected by Head` partner sees the reason and can edit and resubmit.

## Correctness Properties

### Property 1: Draft ownership follows the referral code

For any sign-up referral code and BDE directory, a code that matches a BDE yields a Draft owned by that BDE, and any other code (including empty) yields a Draft owned by Checker 1 with no BDE.

**Validates: Requirements 4.3, 4.4, 4.5**

### Property 2: Sign up creates an unassigned-code Draft

For any valid sign-up account, the built Partner has status `Draft`, source `PARTNER_SELF_SIGNUP`, an empty partner code, and the sign-up name, phone, email, company, website, referral code and heard-about value.

**Validates: Requirements 4.1, 4.2, 4.8**

### Property 3: Submission updates the same record and routes by manager

For any valid profile and any Draft, the built Partner has the same id, source, BDE and manager as the Draft, an empty partner code, and status `Pending Manager` if the Draft has a manager, otherwise `Pending Head`.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 11.3**

### Property 4: Profile validation matches the field rules

For any profile values, a step reports errors exactly when a required field is empty, the PAN does not match `AAAAA9999A`, an email or phone is malformed, a pincode is non-numeric, an office type is missing for Multi Branch or Franchise, or the PAN document is missing.

**Validates: Requirements 7.4, 7.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6**

### Property 5: Sign-up pre-fill

For any sign-up account, the initial profile values contain the account's company as business name and its name, email and phone as owner details.

**Validates: Requirements 7.12**

### Property 6: Signup validation

For any sign-up values, validation passes exactly when name, designation and company have at least two non-blank characters, the email, website and 10-digit mobile phone are valid, and the phone is verified.

**Validates: Requirements 2.5, 2.6, 2.7, 2.8, 3.5**

### Property 7: Partner codes are unique and sequential

For any set of existing partners, the generated code matches `PART_\d{5}`, is not equal to any existing code, and its number is one above the highest existing number.

**Validates: Requirements 10.2, 10.3**

### Property 8: Locked sections follow approval

For any Partner status, Dashboard, My Leads and Performance are available exactly when the status is `Active`.

**Validates: Requirements 6.4, 6.6**

## Error Handling

- Sign up and profile errors are shown inline per field. A failed Next keeps the user on the step.
- Wrong OTP shows "Incorrect OTP" and keeps the phone unverified.
- Login with an unknown number shows a sign-up prompt.

## Testing Strategy

Property tests (fast-check, at least 100 iterations) cover Properties 1 to 7 against the pure helpers in `partnerProfile.ts`. Example-based tests cover the landing page sections, the login unknown-number message, the left pane entries, the rejection banner, and the read-only approved profile. Property 8 is checked with one example per status.

Test files: `src/tests/unit/partnerProfile.test.ts` and `src/tests/properties/partnerProfile.test.ts`.

## Out of Scope

- Real OTP delivery and authentication.
- Backend storage and server-side ownership checks.
- Real file upload (documents are recorded by name only).
- Commission configuration.
- Marketing copy sign-off.

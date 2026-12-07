# Requirements Document

## Introduction

This document specifies the external Partner Portal: the public landing page, partner sign up and login, and the self-service "Complete your profile" onboarding that ends in an approved Partner with a Partner_Code. It covers only the partner-facing experience and the points where it creates or updates records that internal teams see in Partner Management. Internal partner onboarding is specified separately and is not changed here.

Ownership follows a maker-checker model. The RM and the BDE are makers, the Manager is Checker 1, and the Head is Checker 2.

## Glossary

- **Partner_Portal**: The external, partner-facing web experience described in this document.
- **Landing_Page**: The public page shown before login, with Sign up and Login actions.
- **Signup_Form**: The form a prospective partner completes to register.
- **Login_Form**: The form a registered partner completes to enter the Partner_Portal.
- **Partner**: A business that refers leads to Zolve. A Partner record has a status of Draft, Pending Manager, Pending Head, Active, or Rejected by Head.
- **Partner_Code**: The unique identifier of an approved Partner, in the format `PART_` followed by five digits.
- **Draft**: A Partner record created at sign up, before the profile is submitted.
- **Profile_Form**: The "Complete your profile" form with three steps: Business details, Business potential, Documents.
- **Profile_Section**: The Profile entry in the left pane of the Partner_Portal.
- **Left_Pane**: The navigation list of the Partner_Portal, with Profile, Dashboard, My Leads and Performance.
- **Locked_Section**: A Left_Pane section replaced by an "account not active yet" message.
- **Referral_Code**: An optional code entered at sign up that identifies a BDE.
- **BDE**: Business Development Executive, a maker.
- **Manager**: Checker 1 in the maker-checker model.
- **Head**: Checker 2 in the maker-checker model.
- **Owner**: The BDE or Manager under whom a Draft is held.
- **My_Drafts**: The internal list of Drafts held by a BDE.
- **Partner_Management**: The internal screen where internal teams review Partners.
- **Verification_Tracker**: The three-step indicator: Profile submitted, Verification, Partner code created.
- **OTP**: A one-time code sent to a phone number to verify it.

## Requirements

### Requirement 1: Public landing page

**User Story:** As a prospective partner, I want to see what partnering with Zolve offers, so that I can decide to sign up or log in.

#### Acceptance Criteria

1. WHEN a visitor opens the Partner_Portal without a signed-in account, THE Partner_Portal SHALL display the Landing_Page.
2. THE Landing_Page SHALL display a hero section, benefits, products, partner vendors, a three-step "how to partner" section, FAQs, and a footer.
3. THE Landing_Page SHALL display a Sign up action and a Login action.
4. WHEN a visitor selects Sign up, THE Landing_Page SHALL open the Signup_Form.
5. WHEN a visitor selects Login, THE Landing_Page SHALL open the Login_Form.
6. WHEN a visitor selects Sign up inside the Login_Form, THE Landing_Page SHALL replace the Login_Form with the Signup_Form.

### Requirement 2: Sign up form

**User Story:** As a prospective partner, I want to register with my personal and company details, so that Zolve can start my onboarding.

#### Acceptance Criteria

1. THE Signup_Form SHALL collect full name, phone, email and designation under Personal.
2. THE Signup_Form SHALL collect company name and company website under Company.
3. THE Signup_Form SHALL offer an optional Referral_Code field and an optional "How did you hear about us" dropdown with the options Zolve Executive, Linkedin, Google, Education Consultant, and Others.
4. THE Signup_Form SHALL omit a pincode field.
5. IF the full name, designation or company name has fewer than two non-blank characters, THEN THE Signup_Form SHALL mark the field invalid and block submission.
6. IF the email is not a valid email address, THEN THE Signup_Form SHALL mark the email invalid and block submission.
7. IF the company website is not a valid domain, THEN THE Signup_Form SHALL mark the website invalid and block submission.
8. IF the phone is not a 10-digit mobile number starting with 6, 7, 8 or 9, THEN THE Signup_Form SHALL mark the phone invalid and block submission.

### Requirement 3: Phone verification at sign up

**User Story:** As Zolve, I want each sign up tied to a verified phone number, so that the phone number can serve as the login identity.

#### Acceptance Criteria

1. WHEN a visitor enters a valid phone number and requests an OTP, THE Signup_Form SHALL send an OTP to that number and display an OTP entry field.
2. WHEN the visitor enters the correct OTP, THE Signup_Form SHALL mark the phone as verified.
3. IF the visitor enters an incorrect OTP, THEN THE Signup_Form SHALL display an "Incorrect OTP" message and keep the phone unverified.
4. WHEN the visitor changes the phone number after it was verified, THE Signup_Form SHALL clear the verified state.
5. IF the phone is not verified, THEN THE Signup_Form SHALL block submission and display a message asking the visitor to verify the phone number.

### Requirement 4: Draft creation and ownership

**User Story:** As an internal team member, I want every self-registered partner to land with a clear owner, so that no sign up goes unreviewed.

#### Acceptance Criteria

1. WHEN a visitor submits a valid Signup_Form, THE Partner_Portal SHALL create a Partner with status Draft and source `PARTNER_SELF_SIGNUP`.
2. WHEN a Draft is created, THE Partner_Portal SHALL copy the sign-up name, phone, email, company name, website, Referral_Code and "How did you hear about us" value to the Draft.
3. WHEN the Referral_Code matches the code of a BDE, THE Partner_Portal SHALL hold the Draft under that BDE and the Draft SHALL appear in that BDE's My_Drafts and in that BDE's Manager's team view.
4. IF the Referral_Code is empty, THEN THE Partner_Portal SHALL hold the Draft under the Manager (Checker 1).
5. IF the Referral_Code does not match any BDE, THEN THE Partner_Portal SHALL hold the Draft under the Manager (Checker 1).
6. THE Partner_Portal SHALL omit the assigned Owner from every partner-facing screen.
7. THE Partner_Portal SHALL omit any control for choosing a BDE, Manager, commission or product restriction.
8. WHEN a Draft is created, THE Partner_Portal SHALL leave the Partner_Code empty.
9. WHEN a Draft is created, THE Partner_Portal SHALL display a thank-you message stating that the team will contact the partner and that the partner can log in with the phone number and an OTP to complete the profile.
10. THE Partner_Management screen SHALL list each self-registered Partner as Draft or Awaiting approval according to its status.

### Requirement 5: Login

**User Story:** As a registered partner, I want to log in with my phone number and an OTP, so that I can return to my account without a password.

#### Acceptance Criteria

1. THE Login_Form SHALL collect a phone number and an OTP, and SHALL omit a password field.
2. WHEN a visitor enters the correct OTP for a phone number that has an account, THE Partner_Portal SHALL sign the visitor in and display the Partner_Portal workspace.
3. IF the phone number has no account, THEN THE Login_Form SHALL display a message asking the visitor to sign up first.
4. IF the phone is not verified by OTP, THEN THE Login_Form SHALL block login and display a message asking the visitor to verify the phone number.
5. WHEN a signed-in partner selects Logout, THE Partner_Portal SHALL end the session and display the Landing_Page.

### Requirement 6: Workspace before approval

**User Story:** As a partner awaiting approval, I want to be taken to my profile, so that I know what to do next.

#### Acceptance Criteria

1. THE Left_Pane SHALL display Profile, Dashboard, My Leads and Performance.
2. THE Left_Pane SHALL omit an Add Leads entry.
3. WHEN a partner whose Partner is not Active signs in, THE Partner_Portal SHALL open the Profile_Section.
4. WHILE the Partner is not Active, THE Partner_Portal SHALL display the Dashboard, My Leads and Performance sections as Locked_Sections.
5. WHILE a section is a Locked_Section, THE Partner_Portal SHALL display an "account isn't active yet" message and a Go to Profile action.
6. WHEN the Partner becomes Active, THE Partner_Portal SHALL unlock Dashboard, My Leads and Performance.
7. WHEN a partner whose Partner is Active signs in, THE Partner_Portal SHALL open the Dashboard.

### Requirement 7: Profile form structure

**User Story:** As a partner, I want to submit my business details in a guided form, so that Zolve can verify me.

#### Acceptance Criteria

1. THE Profile_Form SHALL present three steps in this order: Business details, Business potential, Documents.
2. THE Profile_Form SHALL omit Commission and Products fields and product restriction fields.
3. THE Profile_Form SHALL collect these Business details: business name, partner country, user type, partner type, partner scale, PAN, CIN, GST, bank details, owner, contact persons, registered address, and branch address.
4. WHERE the partner scale is Multi Branch or Franchise, THE Profile_Form SHALL require an office type of Head Office or Branch.
5. WHEN the partner scale changes to a value other than Multi Branch or Franchise, THE Profile_Form SHALL clear the office type.
6. THE Profile_Form SHALL treat CIN and GST as optional.
7. THE Profile_Form SHALL collect bank details of account owner name, bank name, account number, IFSC code and account type.
8. WHILE the "same as owner" option is selected, THE Profile_Form SHALL use the owner as the contact person.
9. WHILE the "same as owner" option is cleared, THE Profile_Form SHALL require name, designation, email and phone for each contact person.
10. THE Profile_Form SHALL collect country-wise students per year under Business potential.
11. THE Profile_Form SHALL collect PAN as a required document, and agreement, GST, CIN and other documents as optional under Documents.
12. WHEN the Profile_Form opens for a partner without a submitted profile, THE Profile_Form SHALL pre-fill the business name from the sign-up company, and the owner name, owner phone and owner email from the sign-up name, phone and email.

### Requirement 8: Profile validation

**User Story:** As Zolve, I want complete and well-formed profiles, so that verification does not stall on missing data.

#### Acceptance Criteria

1. IF the business name, partner country, partner type or partner scale is empty, THEN THE Profile_Form SHALL mark the field as required and block progress from Business details.
2. IF the PAN does not match five letters, four digits and one letter, THEN THE Profile_Form SHALL mark the PAN invalid and block progress from Business details.
3. IF the owner name is empty, the owner email is not a valid email, or the owner phone does not have 7 to 15 digits, THEN THE Profile_Form SHALL mark the field invalid and block progress from Business details.
4. IF the registered address line 1, city, state or country is empty, or the pincode is not numeric, THEN THE Profile_Form SHALL mark the field invalid and block progress from Business details.
5. WHILE the branch address is not the same as the registered address, THE Profile_Form SHALL apply the registered address rules to the branch address.
6. IF the PAN document is missing, THEN THE Profile_Form SHALL block submission and display "PAN card is required".
7. WHEN a partner selects Next on a step with invalid fields, THE Profile_Form SHALL stay on the step, highlight the invalid fields and display a prompt to fix them.
8. IF a partner selects Submit while any step is invalid, THEN THE Profile_Form SHALL navigate to the first invalid step and highlight the invalid fields.

### Requirement 9: Profile submission and review routing

**User Story:** As a partner, I want my submitted profile sent for verification, so that I can get a Partner_Code.

#### Acceptance Criteria

1. WHEN a partner submits a valid profile, THE Partner_Portal SHALL update the existing Draft with the profile values, without creating a second Partner record.
2. WHEN a partner submits a valid profile and the Draft has a Manager, THE Partner_Portal SHALL set the status to Pending Manager.
3. WHEN a partner submits a valid profile and the Draft has no Manager, THE Partner_Portal SHALL set the status to Pending Head.
4. WHEN a partner submits a valid profile, THE Partner_Portal SHALL leave the Partner_Code empty and record the submission in the approval history and activity history.
5. WHEN a partner submits a valid profile, THE Partner_Portal SHALL keep the Draft's source `PARTNER_SELF_SIGNUP`, BDE and Manager unchanged.
6. WHEN a profile is submitted, THE Partner_Portal SHALL display "We will verify the details and create your code shortly" and the Verification_Tracker with Profile submitted complete and Verification in progress.
7. WHILE the Partner status is Pending Manager or Pending Head, THE Profile_Section SHALL display the submitted details in read-only form.

### Requirement 10: Approval and Partner_Code

**User Story:** As an approved partner, I want my Partner_Code and full portal access, so that I can start submitting leads.

#### Acceptance Criteria

1. WHEN the final approval is given, THE Partner_Portal SHALL set the Partner status to Active.
2. WHEN a Partner becomes Active, THE Partner_Portal SHALL generate a Partner_Code in the format `PART_` followed by five digits, one above the highest existing numeric Partner_Code.
3. THE Partner_Portal SHALL assign each Active Partner a Partner_Code that no other Partner has.
4. WHILE the Partner is Active, THE Profile_Section SHALL display the details in read-only form, the Partner_Code, and the Verification_Tracker with all three steps complete.

### Requirement 11: Rejected profiles

**User Story:** As a partner whose profile was rejected, I want to see why and fix it, so that I can be approved.

#### Acceptance Criteria

1. WHILE the Partner status is Rejected by Head, THE Profile_Section SHALL display the rejection reason above the Profile_Form.
2. WHILE the Partner status is Rejected by Head, THE Profile_Form SHALL allow the partner to edit the details.
3. WHEN a partner resubmits a rejected profile, THE Partner_Portal SHALL move the Partner to Pending Manager when a Manager exists, and otherwise to Pending Head.

## Out of Scope

- Real OTP delivery and authentication.
- Backend storage.
- Real file upload.
- Commission configuration.
- Marketing copy sign-off.

# Terms of Service for Stickee

**Last Updated:** January 1, 2027  
**Application:** Stickee v2.2.0 and later versions until these Terms are replaced  
**Developer:** [slammers001](https://github.com/slammers001)

---

## 1. Acceptance of Terms

By downloading, installing, accessing, or using Stickee ("the Application" or "the Service"), you agree to these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the Service. If you use Stickee on behalf of an organization, you confirm that you have authority to accept these Terms for that organization.

---

## 2. Description of the Service

Stickee is a sticky note and task management application available on the web and as a desktop app. The current version is v2.2.0. Features include notes with colors, titles, statuses, pinning and drag-to-reorder, checklists, search, list/grid/kanban views, templates, emoji reactions, archive and trash, note and standalone reminders with desktop notifications, file attachments, JSON export/import, font and theme customization, voice input tools, and issue tickets.

Stickee is provided free of charge and "as is." Features may be added, changed, or removed between versions.

---

## 3. Accounts and Security

### 3.1 Account Types

You can use Stickee with an email and password account or as a guest. Guest accounts use a display name and password instead of an email address, and a generated internal address ending in `@guest.stickee.local`. Guest accounts do not require email verification. Some features, such as submitting issue tickets and loading the PostHog support widget, are only available to signed-in accounts with a verified email address.

### 3.2 Your Responsibilities

You are responsible for keeping your password secure, for all activity under your account, and for the accuracy of information you provide. Choose a strong password and do not reuse it from other services. If you believe your account has been compromised, contact us using the details in Section 15. Guest accounts cannot be recovered by email, so keep your guest name and password safe.

### 3.3 Terms Agreement

When you agree to these Terms, a flag is stored in your browser or app storage and, when available, your agreement and the time of agreement are recorded in our database against your user account.

---

## 4. License and Acceptable Use

Stickee's source code is published under the MIT License in the project repository, and your rights to use, copy, modify, and distribute the source code are governed by that license. Your use of the hosted Service and official builds is also subject to these Terms. You agree not to:

- Use Stickee for any unlawful, harmful, or fraudulent purpose
- Upload or store content that infringes others' rights or that you do not have permission to store
- Attempt to access another user's account, notes, reminders, attachments, or tickets
- Probe, bypass, or interfere with authentication, row-level security, rate limits, or other security controls
- Interfere with or overload the Service or its third-party providers
- Use automated means to scrape or bulk-access the Service without permission
- Resell or rent access to the hosted Service

---

## 5. Your Content and Intellectual Property

### 5.1 Your Content

You keep ownership of the notes, titles, checklist items, reminders, attachments, profile details, and other content you create in Stickee ("Your Content"). You grant us a limited license to host, store, transmit, and display Your Content only as needed to operate the Service for you. You are responsible for Your Content and for having the rights needed to store it.

### 5.2 Stickee Property

Except for open-source code available under the MIT License, all rights, title, and interest in Stickee remain with slammers001, including the name, branding, visual design, documentation, and original application code.

---

## 6. Data, Storage, and Privacy

### 6.1 Where Your Data Is Stored

Stickee stores account details, notes, checklist items, reactions, reminders, ticket submissions, and related metadata in Supabase (a hosted Postgres database and authentication service). Access is restricted to your account through authentication and row-level security policies. Account sessions and preferences such as theme, font settings, profile cache, and the local terms flag are stored on your device.

### 6.2 Note Encoding

Note content and titles are encoded before being stored and decoded by the app when loaded. This is basic obfuscation, not end-to-end encryption, and it should not be treated as a substitute for keeping sensitive information out of your notes. Do not store passwords, payment details, government identifiers, or other highly sensitive data in Stickee.

### 6.3 Attachments

Files you attach to notes (up to 10 MB per file) are stored in private object storage through Neon serverless functions and an S3-compatible storage provider. Attachment files are not public and are served through signed URLs that expire after about one hour. Attachment metadata is stored in Supabase.

### 6.4 Analytics and Support Widget

PostHog is loaded only after you sign in to an account with a verified email address; guest accounts do not load it. For those accounts, Stickee sends product analytics and can show a support chat widget. PostHog is configured with autocapture, which records interactions such as clicks, form submissions, and page views, and it may set cookies on the simicodes.xyz domain. Our serverless identity function validates your Supabase session and generates a hashed identifier so PostHog can associate events with your account without exposing your raw user ID. If you prefer not to participate, you can block PostHog through privacy settings, browser extensions, or network blocking; the core note features continue to work.

### 6.5 Other Third-Party Services

Stickee also relies on Neon (serverless functions), an S3-compatible object storage provider (attachments), Supabase (authentication and database), Google Fonts (loading font files), and hosting providers such as Vercel for the web app. These providers process data only as needed to deliver the Service and are subject to their own terms and privacy policies. We do not sell your personal information.

### 6.6 Retention and Deletion

Notes remain in your account until you delete them. Deleted notes move to Trash, where you can restore them or permanently delete them; archived notes can be deleted or moved to Trash. Attachments can be removed from notes. To request deletion of your account and associated cloud data, contact us using the details in Section 15 from the email address linked to your account, or provide your guest name and password for a guest account. Some records may be retained where required by law or for legitimate security and backup purposes.

### 6.7 Data Responsibility

You are responsible for backing up important content using the JSON export feature, protecting your device and credentials, and maintaining the security of your system. Cloud sync and storage are provided as conveniences and are not a guaranteed backup service.

---

## 7. Reminders and Notifications

Reminders and desktop notifications are delivered through your browser or operating system while the app is running and you have granted notification permission. Delivery is not guaranteed and may be affected by device settings, focus modes, or the app being closed. Do not rely on Stickee reminders for time-critical, medical, safety, or financial matters.

---

## 8. Tickets and Feedback

Accounts with a verified email address can submit issue tickets (bug reports, feature requests, and questions) through the app. Ticket content is stored in Supabase and associated with your account. Do not include passwords, payment details, or confidential information in a ticket.

---

## 9. Availability, Updates, and Changes to These Terms

### 9.1 Application Updates

We may release updates, patches, or new versions of Stickee. These Terms apply to all updates unless they come with new terms. We may also modify, suspend, or discontinue all or part of the Service at any time.

### 9.2 Terms Updates

We may update these Terms from time to time. The "Last Updated" date at the top will change, and material changes may be announced in the app or in the repository. Continued use of Stickee after updated Terms take effect constitutes acceptance of the revised Terms.

---

## 10. Disclaimer of Warranties

**STICKEE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:**

- MERCHANTABILITY
- FITNESS FOR A PARTICULAR PURPOSE
- NON-INFRINGEMENT
- ERROR-FREE OR UNINTERRUPTED OPERATION
- CONTINUOUS AVAILABILITY OR SECURITY
- ACCURACY OR PRESERVATION OF DATA

---

## 11. Limitation of Liability

**TO THE MAXIMUM EXTENT PERMITTED BY LAW, SLAMMERS001 AND CONTRIBUTORS SHALL NOT BE LIABLE FOR:**

- ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES
- DATA LOSS, CORRUPTION, OR FAILURE TO SAVE CONTENT
- LOSS OF PROFITS, BUSINESS, OR OPPORTUNITIES
- MISSED REMINDERS OR NOTIFICATIONS
- ANY CLAIMS ARISING FROM YOUR USE OF OR INABILITY TO USE THE APPLICATION

---

## 12. Termination

You may stop using Stickee at any time. Your right to use the Service ends automatically if you materially breach these Terms. We may suspend or terminate access to the hosted Service if needed to protect users, providers, or the Service. On termination, you may request deletion of your account data as described in Section 6.6. The provisions on intellectual property, disclaimers, limitation of liability, and severability survive termination.

---

## 13. Third-Party Components and Technologies

Stickee v2.2.0 is built with and relies on the following technologies and services:

- React 18 and TypeScript
- Tauri 2 (desktop app framework) and its notification plugin
- Vite and Tailwind CSS
- shadcn/ui, Radix UI, lucide-react, and Tabler Icons
- TanStack Query
- Supabase (authentication, Postgres database, row-level security)
- Neon serverless functions (attachment signing and PostHog identity)
- AWS SDK for S3-compatible private attachment storage
- PostHog (analytics and support widget)
- react-markdown, zod, sonner, next-themes, uuid, and Google Fonts

Open-source components remain subject to their respective licenses. Third-party services are governed by their own terms and privacy policies.

---

## 14. Severability

If any provision of these Terms is found invalid or unenforceable, the remaining provisions will remain in full effect.

---

## 15. Contact Information

For questions about these Terms, privacy, or account deletion, email [hi@simicodes.xyz](mailto:hi@simicodes.xyz) or reach out on GitHub: [github.com/slammers001](https://github.com/slammers001).

---

**Acknowledgement:** By using Stickee, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.

**Version:** Terms v3.0 for Stickee v2.2.0

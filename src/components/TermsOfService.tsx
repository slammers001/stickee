import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TermsOfServiceProps {
  isOpen: boolean;
  onClose: () => void;
  onAgree?: () => void;
}

export const TermsOfService = ({ isOpen, onClose, onAgree }: TermsOfServiceProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-background border-3 border-foreground rounded-lg max-w-4xl max-h-[90vh] flex flex-col neo-box-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b-2 border-foreground flex-shrink-0">
          <h2 className="font-display text-2xl" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>Terms of Service for Stickee</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close terms of service">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="prose prose-sm max-w-none" style={{ fontFamily: 'Onest, sans-serif' }}>
            <p className="text-sm text-muted-foreground mb-6">
              <strong>Last Updated:</strong> January 1, 2027<br />
              <strong>Application:</strong> Stickee v2.2.0 and later versions until these Terms are replaced<br />
              <strong>Developer:</strong> <a href="https://github.com/slammers001" target="_blank" rel="noopener noreferrer" className="dark:text-white underline hover:text-pink transition-colors dark:hover:text-pink">slammers001</a>
            </p>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>1. Acceptance of Terms</h3>
              <p className="text-sm">
                By downloading, installing, accessing, or using Stickee ("the Application" or "the Service"), you agree to these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the Service. If you use Stickee on behalf of an organization, you confirm that you have authority to accept these Terms for that organization.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>2. Description of the Service</h3>
              <p className="text-sm mb-3">
                Stickee is a sticky note and task management application available on the web and as a desktop app. The current version is v2.2.0. Features include notes with colors, titles, statuses, pinning and drag-to-reorder, checklists, search, list/grid/kanban views, templates, emoji reactions, archive and trash, note and standalone reminders with desktop notifications, file attachments, JSON export/import, font and theme customization, voice input tools, and issue tickets.
              </p>
              <p className="text-sm">
                Stickee is provided free of charge and "as is." Features may be added, changed, or removed between versions.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>3. Accounts and Security</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>3.1 Account Types</h4>
                  <p className="text-sm">
                    You can use Stickee with an email and password account or as a guest. Guest accounts use a display name and password instead of an email address, and a generated internal address ending in @guest.stickee.local. Guest accounts do not require email verification. Some features, such as submitting issue tickets and loading the PostHog support widget, are only available to signed-in accounts with a verified email address.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>3.2 Your Responsibilities</h4>
                  <p className="text-sm">
                    You are responsible for keeping your password secure, for all activity under your account, and for the accuracy of information you provide. Choose a strong password and do not reuse it from other services. If you believe your account has been compromised, contact us using the details in Section 15. Guest accounts cannot be recovered by email, so keep your guest name and password safe.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>3.3 Terms Agreement</h4>
                  <p className="text-sm">
                    When you agree to these Terms, a flag is stored in your browser or app storage and, when available, your agreement and the time of agreement are recorded in our database against your user account.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>4. License and Acceptable Use</h3>
              <p className="text-sm mb-3">
                Stickee's source code is published under the MIT License in the project repository, and your rights to use, copy, modify, and distribute the source code are governed by that license. Your use of the hosted Service and official builds is also subject to these Terms. You agree not to:
              </p>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>Use Stickee for any unlawful, harmful, or fraudulent purpose</li>
                <li>Upload or store content that infringes others' rights or that you do not have permission to store</li>
                <li>Attempt to access another user's account, notes, reminders, attachments, or tickets</li>
                <li>Probe, bypass, or interfere with authentication, row-level security, rate limits, or other security controls</li>
                <li>Interfere with or overload the Service or its third-party providers</li>
                <li>Use automated means to scrape or bulk-access the Service without permission</li>
                <li>Resell or rent access to the hosted Service</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>5. Your Content and Intellectual Property</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>5.1 Your Content</h4>
                  <p className="text-sm">
                    You keep ownership of the notes, titles, checklist items, reminders, attachments, profile details, and other content you create in Stickee ("Your Content"). You grant us a limited license to host, store, transmit, and display Your Content only as needed to operate the Service for you. You are responsible for Your Content and for having the rights needed to store it.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>5.2 Stickee Property</h4>
                  <p className="text-sm mb-2">
                    Except for open-source code available under the MIT License, all rights, title, and interest in Stickee remain with <a href="https://github.com/slammers001" target="_blank" rel="noopener noreferrer" className="dark:text-white underline hover:text-pink transition-colors dark:hover:text-pink">slammers001</a>, including the name, branding, visual design, documentation, and original application code.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6. Data, Storage, and Privacy</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.1 Where Your Data Is Stored</h4>
                  <p className="text-sm">
                    Stickee stores account details, notes, checklist items, reactions, reminders, ticket submissions, and related metadata in Supabase (a hosted Postgres database and authentication service). Access is restricted to your account through authentication and row-level security policies. Account sessions and preferences such as theme, font settings, profile cache, and the local terms flag are stored on your device.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.2 Note Encoding</h4>
                  <p className="text-sm">
                    Note content and titles are encoded before being stored and decoded by the app when loaded. This is basic obfuscation, not end-to-end encryption, and it should not be treated as a substitute for keeping sensitive information out of your notes. Do not store passwords, payment details, government identifiers, or other highly sensitive data in Stickee.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.3 Attachments</h4>
                  <p className="text-sm">
                    Files you attach to notes (up to 10 MB per file) are stored in private object storage through Neon serverless functions and an S3-compatible storage provider. Attachment files are not public and are served through signed URLs that expire after about one hour. Attachment metadata is stored in Supabase.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.4 Analytics and Support Widget</h4>
                  <p className="text-sm">
                    PostHog is loaded only after you sign in to an account with a verified email address; guest accounts do not load it. For those accounts, Stickee sends product analytics and can show a support chat widget. PostHog is configured with autocapture, which records interactions such as clicks, form submissions, and page views, and it may set cookies on the simicodes.xyz domain. Our serverless identity function validates your Supabase session and generates a hashed identifier so PostHog can associate events with your account without exposing your raw user ID. If you prefer not to participate, you can block PostHog through privacy settings, browser extensions, or network blocking; the core note features continue to work.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.5 Other Third-Party Services</h4>
                  <p className="text-sm">
                    Stickee also relies on Neon (serverless functions), an S3-compatible object storage provider (attachments), Supabase (authentication and database), Google Fonts (loading font files), and hosting providers such as Vercel for the web app. These providers process data only as needed to deliver the Service and are subject to their own terms and privacy policies. We do not sell your personal information.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.6 Retention and Deletion</h4>
                  <p className="text-sm">
                    Notes remain in your account until you delete them. Deleted notes move to Trash, where you can restore them or permanently delete them; archived notes can be deleted or moved to Trash. Attachments can be removed from notes. To request deletion of your account and associated cloud data, contact us using the details in Section 15 from the email address linked to your account, or provide your guest name and password for a guest account. Some records may be retained where required by law or for legitimate security and backup purposes.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>6.7 Data Responsibility</h4>
                  <p className="text-sm">
                    You are responsible for backing up important content using the JSON export feature, protecting your device and credentials, and maintaining the security of your system. Cloud sync and storage are provided as conveniences and are not a guaranteed backup service.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>7. Reminders and Notifications</h3>
              <p className="text-sm">
                Reminders and desktop notifications are delivered through your browser or operating system while the app is running and you have granted notification permission. Delivery is not guaranteed and may be affected by device settings, focus modes, or the app being closed. Do not rely on Stickee reminders for time-critical, medical, safety, or financial matters.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>8. Tickets and Feedback</h3>
              <p className="text-sm">
                Accounts with a verified email address can submit issue tickets (bug reports, feature requests, and questions) through the app. Ticket content is stored in Supabase and associated with your account. Do not include passwords, payment details, or confidential information in a ticket.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>9. Availability, Updates, and Changes to These Terms</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>9.1 Application Updates</h4>
                  <p className="text-sm">
                    We may release updates, patches, or new versions of Stickee. These Terms apply to all updates unless they come with new terms. We may also modify, suspend, or discontinue all or part of the Service at any time.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>9.2 Terms Updates</h4>
                  <p className="text-sm">
                    We may update these Terms from time to time. The "Last Updated" date at the top will change, and material changes may be announced in the app or in the repository. Continued use of Stickee after updated Terms take effect constitutes acceptance of the revised Terms.
                  </p>
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>10. Disclaimer of Warranties</h3>
              <p className="text-sm font-bold mb-2">
                STICKEE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
              </p>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>MERCHANTABILITY</li>
                <li>FITNESS FOR A PARTICULAR PURPOSE</li>
                <li>NON-INFRINGEMENT</li>
                <li>ERROR-FREE OR UNINTERRUPTED OPERATION</li>
                <li>CONTINUOUS AVAILABILITY OR SECURITY</li>
                <li>ACCURACY OR PRESERVATION OF DATA</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>11. Limitation of Liability</h3>
              <p className="text-sm font-bold mb-2">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, SLAMMERS001 AND CONTRIBUTORS SHALL NOT BE LIABLE FOR:
              </p>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES</li>
                <li>DATA LOSS, CORRUPTION, OR FAILURE TO SAVE CONTENT</li>
                <li>LOSS OF PROFITS, BUSINESS, OR OPPORTUNITIES</li>
                <li>MISSED REMINDERS OR NOTIFICATIONS</li>
                <li>ANY CLAIMS ARISING FROM YOUR USE OF OR INABILITY TO USE THE APPLICATION</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>12. Termination</h3>
              <p className="text-sm mb-3">
                You may stop using Stickee at any time. Your right to use the Service ends automatically if you materially breach these Terms. We may suspend or terminate access to the hosted Service if needed to protect users, providers, or the Service. On termination, you may request deletion of your account data as described in Section 6.6. The provisions on intellectual property, disclaimers, limitation of liability, and severability survive termination.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>13. Third-Party Components and Technologies</h3>
              <p className="text-sm mb-3">
                Stickee v2.2.0 is built with and relies on the following technologies and services:
              </p>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>React 18 and TypeScript</li>
                <li>Tauri 2 (desktop app framework) and its notification plugin</li>
                <li>Vite and Tailwind CSS</li>
                <li>shadcn/ui, Radix UI, lucide-react, and Tabler Icons</li>
                <li>TanStack Query</li>
                <li>Supabase (authentication, Postgres database, row-level security)</li>
                <li>Neon serverless functions (attachment signing and PostHog identity)</li>
                <li>AWS SDK for S3-compatible private attachment storage</li>
                <li>PostHog (analytics and support widget)</li>
                <li>react-markdown, zod, sonner, next-themes, uuid, and Google Fonts</li>
              </ul>
              <p className="text-sm mt-3">
                Open-source components remain subject to their respective licenses. Third-party services are governed by their own terms and privacy policies.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>14. Severability</h3>
              <p className="text-sm">
                If any provision of these Terms is found invalid or unenforceable, the remaining provisions will remain in full effect.
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>15. Contact Information</h3>
              <p className="text-sm">
                For questions about these Terms, privacy, or account deletion, email: <a href="mailto:hi@simicodes.xyz" className="text-black underline hover:text-primary transition-colors" target="_blank" rel="noopener noreferrer">hi@simicodes.xyz</a> or reach out on GitHub: <a href="https://github.com/slammers001" className="text-black underline hover:text-primary transition-colors" target="_blank" rel="noopener noreferrer">github.com/slammers001</a>.
              </p>
            </section>

            <div className="border-t-2 border-foreground pt-6 mt-8">
              <p className="text-sm font-bold mb-2" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>Acknowledgement:</p>
              <p className="text-sm">
                By using Stickee, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                <strong>Version:</strong> Terms v3.0 for Stickee v2.2.0
              </p>
            </div>
          </div>
        </div>

        {onAgree && (
          <div className="flex flex-col-reverse gap-3 border-t-2 border-foreground p-4 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose}>
              Back
            </Button>
            <Button onClick={onAgree}>
              I Have Read and Agree
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

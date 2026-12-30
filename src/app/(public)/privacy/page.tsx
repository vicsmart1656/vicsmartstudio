import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What personal data VicSmart Studio collects, why, who it's shared with, and your rights.",
};

const mail = <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>;

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          VicSmart Studio is a one-person YouTube production studio run by Victor. This policy
          explains what personal data we collect when you use vicsmart.studio, why we need it, who
          helps us process it, and the rights you have under the Nigeria Data Protection Act 2023
          (and similar laws where you live).
        </p>
      }
      sections={[
        {
          id: "who",
          title: "Who is responsible for your data",
          body: (
            <p>
              VicSmart Studio (&ldquo;we&rdquo;, &ldquo;us&rdquo;), operated by Victor in Nigeria,
              is the data controller for the personal data described here. Contact us about anything
              in this policy at {mail}.
            </p>
          ),
        },
        {
          id: "collect",
          title: "What we collect",
          body: (
            <>
              <p>
                <strong>Account details you give us:</strong> your name, email address, password
                (stored only as a secure hash, never in readable form) and, if you add one, a
                profile photo. If you sign in with Google, we receive your name, email address and
                profile picture from Google.
              </p>
              <p>
                <strong>Project information:</strong> your answers to the order questions (the
                brief), the messages you exchange with Victor, files you upload or receive, custom
                offers, order history, and short reviews Victor may write about working with you
                after a completed project.
              </p>
              <p>
                <strong>Payment information:</strong> payments are handled by Paystack. We receive
                and store the payment reference, amount, currency, status and payment method type
                (for example &ldquo;card&rdquo; or &ldquo;bank transfer&rdquo;). We never see or
                store your full card number or bank login.
              </p>
              <p>
                <strong>Information collected automatically:</strong>
              </p>
              <ul>
                <li>
                  Your country, worked out once from your connection when you first sign in. It is
                  shown on your profile and to Victor.
                </li>
                <li>
                  Your time zone (from your browser) and when you were last active, so Victor can
                  see your local time and whether you&apos;re online in Messages, and you can see
                  his.
                </li>
                <li>
                  Signed-in sessions: IP address, browser and device type, so you can review and
                  sign out devices in Settings.
                </li>
                <li>
                  Security records of important account actions (such as password changes), to
                  protect your account.
                </li>
                <li>
                  Anonymous counts of service page views and clicks, which aren&apos;t linked to
                  you.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "use",
          title: "How we use it, and why we're allowed to",
          body: (
            <ul>
              <li>
                <strong>To provide the services you order</strong>: running your account, producing
                and delivering your work, messages, calls and payments. Legal basis: performing our
                contract with you.
              </li>
              <li>
                <strong>To keep accounts and payments secure</strong>: sign-in checks, email
                confirmation codes, fraud prevention and security records. Legal basis: our
                legitimate interest in protecting the service and you.
              </li>
              <li>
                <strong>To send service emails</strong>: order updates, delivery notices, receipts
                and security alerts. You can turn off order, message and offer emails in Settings;
                receipts and security emails are always sent.
              </li>
              <li>
                <strong>To keep records the law requires</strong>, such as payment and tax records.
                Legal basis: legal obligation.
              </li>
              <li>
                <strong>Studio news and tips</strong>, only if you switch this on in Settings. Legal
                basis: your consent, which you can withdraw at any time.
              </li>
            </ul>
          ),
        },
        {
          id: "share",
          title: "Who we share it with",
          body: (
            <>
              <p>
                We don&apos;t sell your data or use it for advertising. We share it only with the
                service providers that run VicSmart, each bound to use it only for us:
              </p>
              <ul>
                <li>
                  <strong>Supabase</strong>: database and file storage.
                </li>
                <li>
                  <strong>Vercel</strong>: website hosting.
                </li>
                <li>
                  <strong>Resend</strong>: sending emails.
                </li>
                <li>
                  <strong>Paystack</strong>: processing payments, under its own privacy policy.
                </li>
                <li>
                  <strong>Google</strong>: &ldquo;Continue with Google&rdquo; sign-in, if you use
                  it, and Google Meet for calls you join from Messages. What happens during a Meet
                  call is covered by Google&apos;s privacy policy.
                </li>
              </ul>
              <p>
                We may also disclose data when the law requires it, or to protect the rights and
                safety of you, us or others.
              </p>
            </>
          ),
        },
        {
          id: "transfers",
          title: "Data stored outside Nigeria",
          body: (
            <p>
              Some of these providers store data on servers outside Nigeria (for example in the EU
              or the United States). Where that happens, we rely on the safeguards the Nigeria Data
              Protection Act allows, such as the providers&apos; contractual data protection
              commitments.
            </p>
          ),
        },
        {
          id: "retention",
          title: "How long we keep it",
          body: (
            <ul>
              <li>Account and project data: while your account is open.</li>
              <li>
                After you ask us to delete your account, we remove your profile, messages and files,
                except what we must keep by law.
              </li>
              <li>
                Order and payment records: as long as tax and accounting law requires, then deleted.
              </li>
              <li>Email confirmation codes expire after 10 minutes.</li>
            </ul>
          ),
        },
        {
          id: "rights",
          title: "Your rights",
          body: (
            <>
              <p>You can ask us to:</p>
              <ul>
                <li>give you a copy of your personal data, including in a portable format;</li>
                <li>correct anything that is wrong (most details you can edit in Settings);</li>
                <li>delete your data, or limit how we use it;</li>
                <li>stop using it for a purpose you object to;</li>
                <li>withdraw any consent you gave, such as for studio news emails.</li>
              </ul>
              <p>
                Ask in Messages, use &ldquo;Delete your account&rdquo; in Settings, or email {mail}.
                We reply within 30 days. If you&apos;re unhappy with how we handle your data, you
                can complain to the Nigeria Data Protection Commission (NDPC), or to the data
                protection authority where you live.
              </p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies",
          body: (
            <p>
              We use only the cookies needed to keep you signed in and secure. We don&apos;t use
              advertising or third-party tracking cookies, so there&apos;s no cookie banner to
              accept.
            </p>
          ),
        },
        {
          id: "security",
          title: "Security",
          body: (
            <p>
              Data is encrypted in transit, passwords are hashed, files are only available through
              short-lived private links, and the studio account requires two-step sign-in. No system
              is perfectly secure; if a breach affects your data, we&apos;ll tell you and the
              authorities as the law requires.
            </p>
          ),
        },
        {
          id: "children",
          title: "Age",
          body: (
            <p>
              VicSmart is for people aged 18 or over. If you&apos;re under 18, a parent or guardian
              must create the account and place orders for you.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes to this policy",
          body: (
            <p>
              If we change this policy in a way that matters, we&apos;ll update the date at the top
              and let account holders know by email or in the portal before the change takes effect.
            </p>
          ),
        },
      ]}
    />
  );
}

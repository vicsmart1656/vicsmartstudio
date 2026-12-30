import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_CONTACT, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The agreement between you and VicSmart Studio when you create an account or order.",
};

const mail = <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>;

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          These terms are the agreement between you and VicSmart Studio, a one-person YouTube
          production studio run by Victor in Nigeria. By creating an account or placing an order you
          accept them, together with our <Link href="/privacy">Privacy Policy</Link> and{" "}
          <Link href="/refund-policy">Refund Policy</Link>.
        </p>
      }
      sections={[
        {
          id: "account",
          title: "Your account",
          body: (
            <ul>
              <li>You must be 18 or over, or have a parent or guardian order for you.</li>
              <li>Give accurate details and keep your email address up to date.</li>
              <li>
                Keep your password private. You&apos;re responsible for what happens under your
                account; tell us at once if you think someone else has used it.
              </li>
              <li>One account per person or business.</li>
            </ul>
          ),
        },
        {
          id: "services",
          title: "Services and orders",
          body: (
            <>
              <p>
                Each service package, or custom offer Victor sends you in Messages, states the
                scope, deliverables, price, delivery time and number of revisions. That scope is
                saved with your order when you pay and is what we agree to deliver.
              </p>
              <p>
                Work starts once payment goes through and we have what we need from your brief. If
                something important is missing, Victor will ask, and the delivery date may move by
                the time it takes you to reply.
              </p>
              <p>
                Anything beyond the agreed scope (extra videos, longer edits, new concepts) is a new
                order or custom offer.
              </p>
            </>
          ),
        },
        {
          id: "payment",
          title: "Prices and payment",
          body: (
            <ul>
              <li>
                Prices are shown in US dollars or Nigerian naira and are charged in that currency
                through Paystack.
              </li>
              <li>You pay in full when you order; a receipt is emailed to you.</li>
              <li>
                Monthly services cover the month stated in the package. Each month is ordered and
                paid separately; nothing renews automatically.
              </li>
              <li>
                Your bank or card provider may add its own fees or exchange-rate charges; those
                aren&apos;t controlled by us.
              </li>
            </ul>
          ),
        },
        {
          id: "delivery",
          title: "Delivery, revisions and approval",
          body: (
            <>
              <p>
                Victor delivers through your order page. You can then approve the delivery or ask
                for a revision, up to the number of revisions included. A revision means changes to
                the delivered work within the original brief, not a new brief.
              </p>
              <p>
                When you approve a delivery, the order is complete. Please review deliveries
                promptly; if you need more time, tell Victor in Messages.
              </p>
            </>
          ),
        },
        {
          id: "content",
          title: "Your content and ownership",
          body: (
            <ul>
              <li>
                You keep ownership of everything you send us (footage, scripts, logos, channel
                assets). You give us permission to use it only to do your project.
              </li>
              <li>
                You confirm you have the rights to the material you send, and that it doesn&apos;t
                break the law or YouTube&apos;s rules.
              </li>
              <li>
                Once your order is paid in full, you own the final delivered work and can use it
                however you like.
              </li>
              <li>
                Stock music, fonts, footage or other third-party assets included in a delivery are
                licensed under their own terms, which Victor will point out where they matter.
              </li>
              <li>
                Victor won&apos;t show your work publicly (for example in a portfolio) without your
                permission.
              </li>
            </ul>
          ),
        },
        {
          id: "results",
          title: "No guaranteed results",
          body: (
            <p>
              We work hard to improve your videos and channel, but views, subscribers, revenue,
              monetisation approval and how YouTube&apos;s algorithm treats your content are outside
              our control. We don&apos;t guarantee any specific result.
            </p>
          ),
        },
        {
          id: "conduct",
          title: "Working together",
          body: (
            <ul>
              <li>
                Keep communication respectful. Messages and calls (through Google Meet) are for your
                projects.
              </li>
              <li>
                Don&apos;t ask for work that infringes someone else&apos;s rights, misleads viewers,
                or breaks the law or YouTube&apos;s policies. We may decline it.
              </li>
              <li>
                After a completed order, Victor may leave a short review of working with you, which
                appears on your profile.
              </li>
            </ul>
          ),
        },
        {
          id: "cancel",
          title: "Cancellations and refunds",
          body: (
            <p>
              How cancellations and refunds work is set out in our{" "}
              <Link href="/refund-policy">Refund Policy</Link>, which forms part of these terms.
            </p>
          ),
        },
        {
          id: "liability",
          title: "Liability",
          body: (
            <>
              <p>
                Nothing in these terms limits liability that can&apos;t legally be limited. Apart
                from that, our total liability for any order is limited to the amount you paid for
                that order, and we aren&apos;t liable for indirect losses such as lost revenue, lost
                views or lost data you didn&apos;t back up.
              </p>
              <p>Please keep your own copies of files you send us and of your deliveries.</p>
            </>
          ),
        },
        {
          id: "ending",
          title: "Closing your account",
          body: (
            <p>
              You can ask to delete your account at any time from Settings. We may suspend or close
              an account that breaks these terms, after telling you why where we can. Orders already
              paid for are handled under the Refund Policy.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes to these terms",
          body: (
            <p>
              We may update these terms. If a change matters, we&apos;ll tell account holders before
              it takes effect. Orders already placed stay under the terms in force when you paid.
            </p>
          ),
        },
        {
          id: "law",
          title: "Governing law and disputes",
          body: (
            <p>
              These terms are governed by the laws of the Federal Republic of Nigeria. If something
              goes wrong, please contact us first at {mail}; most issues can be sorted out quickly.
              If not, the courts of Nigeria will have jurisdiction, without affecting any consumer
              rights you have where you live.
            </p>
          ),
        },
      ]}
    />
  );
}

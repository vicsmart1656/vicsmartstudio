import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_CONTACT, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "When you can cancel a VicSmart order and how refunds work.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund Policy"
      intro={
        <p>
          Simple and fair: if Victor hasn&apos;t started, you get all your money back. Once work is
          under way, you pay only for what&apos;s been done. This policy is part of our{" "}
          <Link href="/terms">Terms of Service</Link>.
        </p>
      }
      sections={[
        {
          id: "before",
          title: "Before work starts: full refund",
          body: (
            <p>
              If you cancel before Victor has started work on your order, you get a full refund.
              Message Victor as soon as possible after ordering; he&apos;ll confirm whether work has
              begun.
            </p>
          ),
        },
        {
          id: "during",
          title: "After work has started: partial refund",
          body: (
            <p>
              If work has started but nothing has been delivered yet, you can still cancel. Victor
              will refund the part of the price for work not yet done, and tell you how he worked it
              out.
            </p>
          ),
        },
        {
          id: "extension",
          title: "Extensions",
          body: (
            <>
              <p>
                If Victor needs more time, he&apos;ll ask you for an extension before the due date,
                with the reason and a new delivery date. Delays caused by waiting on information
                from you extend the due date automatically.
              </p>
              <p>
                You can accept the extension or decline it. If you decline, you can cancel the order
                and get a refund for the work not yet done, as in section 2.
              </p>
            </>
          ),
        },
        {
          id: "after",
          title: "After delivery",
          body: (
            <>
              <p>
                Once work has been delivered, problems are fixed through the revisions included with
                your order. If a delivery clearly doesn&apos;t match the agreed scope and revisions
                can&apos;t fix it, tell Victor and we&apos;ll agree a fair refund.
              </p>
              <p>
                <strong>Approved orders aren&apos;t refundable.</strong> Approving a delivery
                confirms you&apos;re happy with it and completes the order.
              </p>
            </>
          ),
        },
        {
          id: "how",
          title: "How to ask for a refund",
          body: (
            <ul>
              <li>
                Message Victor from your <Link href="/portal/messages">client portal</Link>, or
                email <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>, with your order
                number (it starts with VS-).
              </li>
              <li>We reply within 2 business days.</li>
              <li>
                Approved refunds go back to the card or account you paid with, through Paystack.
                Your bank usually shows them within 5 to 10 business days.
              </li>
              <li>
                Refunds are made in the currency you paid in. We can&apos;t cover exchange-rate
                differences charged by your bank.
              </li>
            </ul>
          ),
        },
        {
          id: "rights",
          title: "Your legal rights",
          body: (
            <p>
              This policy doesn&apos;t take away any rights you have under consumer protection law,
              including the Federal Competition and Consumer Protection Act in Nigeria.
            </p>
          ),
        },
      ]}
    />
  );
}

"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, CheckCircle2, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { SelectField, Switch, TextArea, TextField } from "@/components/ui/form";
import { FormAlert } from "@/components/auth/fields";
import { cn } from "@/lib/cn";
import { slugify, type ServiceInput } from "@/lib/service-schema";
import { saveService, type SaveState } from "./actions";

type PackageInput = ServiceInput["packages"][number];

const tierLabel = { BASIC: "Basic", STANDARD: "Standard", PREMIUM: "Premium" } as const;

const statusOptions = [
  { value: "DRAFT", label: "Draft: hidden from clients" },
  { value: "ACTIVE", label: "Active: live and orderable" },
  { value: "PAUSED", label: "Paused: hidden, kept for later" },
  { value: "ARCHIVED", label: "Archived: retired" },
];

export function ServiceEditor({
  initial,
  publicUrl,
  justCreated = false,
}: {
  initial: ServiceInput;
  /** Live page URL, when the service is currently public. */
  publicUrl: string | null;
  justCreated?: boolean;
}) {
  const [form, setForm] = useState<ServiceInput>(initial);
  // What the server last accepted: the initial data, or the last successful submit.
  const [baseline] = useState(() => JSON.stringify(initial));
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [state, action, pending] = useActionState<SaveState, FormData>(saveService, {
    status: "idle",
  });
  const alertRef = useRef<HTMLDivElement>(null);
  const errors = state.status === "error" ? state.errors : {};
  const err = (key: string) => errors[key];

  const json = JSON.stringify(form);
  const saved = state.status === "saved" && submitted !== null ? submitted : baseline;
  const dirty = json !== saved;

  // Errors move focus to the summary.
  useEffect(() => {
    if (state.status === "error") alertRef.current?.focus();
  }, [state]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function set<K extends keyof ServiceInput>(key: K, value: ServiceInput[K]) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "title" && !slugTouched) next.slug = slugify(String(value));
      return next;
    });
  }

  function setPackage(i: number, patch: Partial<PackageInput>) {
    set(
      "packages",
      form.packages.map((p, j) => (j === i ? { ...p, ...patch } : p)),
    );
  }

  function setFaq(i: number, patch: Partial<ServiceInput["faqs"][number]>) {
    set(
      "faqs",
      form.faqs.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    );
  }

  function moveFaq(i: number, dir: -1 | 1) {
    const faqs = [...form.faqs];
    [faqs[i], faqs[i + dir]] = [faqs[i + dir], faqs[i]];
    set("faqs", faqs);
  }

  const monthly = form.billing === "MONTHLY";

  return (
    <form
      // Dispatch manually: a plain `action` prop makes React reset the form after
      // submit, which leaves selects and switches showing stale defaults.
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(json);
        const fd = new FormData();
        fd.set("payload", json);
        startTransition(() => action(fd));
      }}
      noValidate
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="flex flex-col gap-6 lg:col-span-8">
        {state.status === "error" && (
          <div ref={alertRef} tabIndex={-1} className="outline-none">
            <FormAlert tone="error">
              {state.message}
              {Object.keys(errors).length > 0 && " Check the fields marked below."}
            </FormAlert>
          </div>
        )}
        {justCreated && state.status === "idle" && (
          <FormAlert tone="success">
            Service created. Keep editing, or set it to Active to publish.
          </FormAlert>
        )}

        <Card
          title="Basics"
          description="What clients see on the Services page and the service page."
        >
          <TextField
            label="Title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            error={err("title")}
            maxLength={90}
            required
          />
          <TextField
            label="Page URL"
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", e.target.value.toLowerCase());
            }}
            error={err("slug")}
            hint={
              <>
                vicsmart.studio/services/<strong>{form.slug || "…"}</strong>
                {initial.id && " · Changing this breaks links people already have."}
              </>
            }
            maxLength={80}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Category"
              value={form.category}
              onChange={(e) => set("category", e.target.value as ServiceInput["category"])}
              options={[
                { value: "PRODUCTION", label: "Production" },
                { value: "GROWTH_SEO", label: "Growth & SEO" },
                { value: "MANAGEMENT", label: "Management" },
              ]}
            />
            <SelectField
              label="Billing"
              value={form.billing}
              onChange={(e) => set("billing", e.target.value as ServiceInput["billing"])}
              options={[
                { value: "ONE_TIME", label: "One-time" },
                { value: "MONTHLY", label: "Monthly retainer" },
              ]}
            />
          </div>
          <TextField
            label="Tagline"
            hint="One line shown on the service card."
            value={form.tagline}
            onChange={(e) => set("tagline", e.target.value)}
            error={err("tagline")}
            maxLength={120}
          />
          <TextArea
            label="Summary"
            hint="First paragraph of “About this service”."
            rows={3}
            value={form.summary}
            onChange={(e) => set("summary", e.target.value)}
            error={err("summary")}
            maxLength={400}
          />
          <TextArea
            label="Full description"
            optional
            hint="Leave a blank line between paragraphs."
            rows={7}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            error={err("description")}
            maxLength={5000}
          />
        </Card>

        <Card
          title="Cover image"
          description="16:9 image for the card and service page. Until you add one, a styled placeholder is shown."
        >
          <TextField
            label="Image link"
            optional
            placeholder="https://… or /images/services/editing.webp"
            value={form.coverImageUrl}
            onChange={(e) => set("coverImageUrl", e.target.value)}
            error={err("coverImageUrl")}
            hint="Image uploads arrive with file storage. For now, paste a link to an image you own."
          />
          <TextField
            label="Image description (alt text)"
            optional
            value={form.coverImageAlt}
            onChange={(e) => set("coverImageAlt", e.target.value)}
            error={err("coverImageAlt")}
            hint="What the image shows, for people using screen readers."
            maxLength={160}
          />
        </Card>

        <Card
          title="Packages"
          description="Offer one to three tiers. Switched-off tiers are hidden; past orders keep their original terms."
          error={err("packages")}
        >
          <div className="flex flex-col gap-4">
            {form.packages.map((p, i) => (
              <fieldset
                key={p.tier}
                className={cn(
                  "flex flex-col gap-4 rounded-md border p-4",
                  p.enabled
                    ? "border-outline-variant bg-surface-container-lowest"
                    : "border-dashed border-outline-variant bg-surface-container-low",
                )}
              >
                <legend className="sr-only">{tierLabel[p.tier]} package</legend>
                <Switch
                  label={tierLabel[p.tier]}
                  description={p.enabled ? "Offered to clients" : "Not offered"}
                  checked={p.enabled}
                  onChange={(e) => setPackage(i, { enabled: e.target.checked })}
                />
                {p.enabled && (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <TextField
                        label="Package name"
                        placeholder="e.g. Single Video Edit"
                        value={p.title}
                        onChange={(e) => setPackage(i, { title: e.target.value })}
                        error={err(`packages.${i}.title`)}
                        maxLength={60}
                      />
                      <TextField
                        label={monthly ? "Price per month (USD)" : "Price (USD)"}
                        inputMode="decimal"
                        leadingIcon={<span className="text-[15px]">$</span>}
                        value={p.price}
                        onChange={(e) => setPackage(i, { price: e.target.value })}
                        error={err(`packages.${i}.price`)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <TextField
                        label="Delivery"
                        type="number"
                        min={1}
                        value={String(p.deliveryValue)}
                        onChange={(e) => setPackage(i, { deliveryValue: e.target.value })}
                        error={err(`packages.${i}.deliveryValue`)}
                      />
                      <SelectField
                        label="Unit"
                        value={p.deliveryUnit}
                        onChange={(e) =>
                          setPackage(i, {
                            deliveryUnit: e.target.value as PackageInput["deliveryUnit"],
                          })
                        }
                        options={[
                          { value: "HOURS", label: "Hours" },
                          { value: "DAYS", label: "Days" },
                          { value: "MONTHS", label: "Months" },
                        ]}
                      />
                      <TextField
                        label="Revisions"
                        type="number"
                        min={0}
                        value={String(p.revisionLimit)}
                        onChange={(e) => setPackage(i, { revisionLimit: e.target.value })}
                        error={err(`packages.${i}.revisionLimit`)}
                        className="col-span-2 sm:col-span-1"
                      />
                    </div>
                    <TextArea
                      label="Short description"
                      optional
                      rows={2}
                      value={p.description}
                      onChange={(e) => setPackage(i, { description: e.target.value })}
                      error={err(`packages.${i}.description`)}
                      maxLength={400}
                    />
                    <TextArea
                      label="What's included"
                      optional
                      hint="One item per line, e.g. “Up to 12 min final runtime”."
                      rows={4}
                      value={p.deliverables.join("\n")}
                      onChange={(e) => setPackage(i, { deliverables: e.target.value.split("\n") })}
                      error={err(`packages.${i}.deliverables`)}
                    />
                    <TextArea
                      label="What you need from the client"
                      optional
                      hint="One item per line. Shown at checkout, e.g. “Raw footage link”."
                      rows={3}
                      value={p.requirements.join("\n")}
                      onChange={(e) => setPackage(i, { requirements: e.target.value.split("\n") })}
                      error={err(`packages.${i}.requirements`)}
                    />
                  </>
                )}
              </fieldset>
            ))}
          </div>
        </Card>

        <Card
          title="FAQs"
          description="Shown on the service page, in this order."
          error={err("faqs")}
        >
          {form.faqs.length === 0 && (
            <p className="type-body-sm text-on-surface-variant">No questions yet.</p>
          )}
          <ol className="flex flex-col gap-4">
            {form.faqs.map((f, i) => (
              <li
                key={i}
                className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-lowest p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="type-label-md text-on-surface-variant">Question {i + 1}</span>
                  <div className="flex gap-1">
                    <IconButton
                      label={`Move question ${i + 1} up`}
                      size="sm"
                      disabled={i === 0}
                      onClick={() => moveFaq(i, -1)}
                    >
                      <ArrowUp aria-hidden className="size-4" />
                    </IconButton>
                    <IconButton
                      label={`Move question ${i + 1} down`}
                      size="sm"
                      disabled={i === form.faqs.length - 1}
                      onClick={() => moveFaq(i, 1)}
                    >
                      <ArrowDown aria-hidden className="size-4" />
                    </IconButton>
                    <IconButton
                      label={`Remove question ${i + 1}`}
                      size="sm"
                      onClick={() =>
                        set(
                          "faqs",
                          form.faqs.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <Trash2 aria-hidden className="size-4 text-error" />
                    </IconButton>
                  </div>
                </div>
                <TextField
                  label="Question"
                  value={f.question}
                  onChange={(e) => setFaq(i, { question: e.target.value })}
                  error={err(`faqs.${i}.question`)}
                  maxLength={200}
                />
                <TextArea
                  label="Answer"
                  rows={3}
                  value={f.answer}
                  onChange={(e) => setFaq(i, { answer: e.target.value })}
                  error={err(`faqs.${i}.answer`)}
                  maxLength={1500}
                />
              </li>
            ))}
          </ol>
          <Button
            variant="secondary"
            className="self-start"
            leadingIcon={<Plus aria-hidden className="size-4" />}
            onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}
            disabled={form.faqs.length >= 20}
          >
            Add question
          </Button>
        </Card>

        <Card title="Search engines" description="Optional. Defaults to the title and summary.">
          <TextField
            label="SEO title"
            optional
            value={form.seoTitle}
            onChange={(e) => set("seoTitle", e.target.value)}
            error={err("seoTitle")}
            maxLength={70}
          />
          <TextArea
            label="SEO description"
            optional
            rows={2}
            value={form.seoDescription}
            onChange={(e) => set("seoDescription", e.target.value)}
            error={err("seoDescription")}
            maxLength={160}
          />
        </Card>
      </div>

      <aside className="lg:col-span-4">
        <div className="sticky top-24 flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-5">
          <SelectField
            label="Status"
            value={form.status}
            onChange={(e) => set("status", e.target.value as ServiceInput["status"])}
            options={statusOptions}
            error={err("status")}
          />
          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={pending}
            leadingIcon={<Save aria-hidden className="size-4.5" />}
          >
            {initial.id ? "Save changes" : "Create service"}
          </Button>
          <p role="status" className="min-h-5 type-body-sm text-on-surface-variant">
            {pending
              ? "Saving…"
              : dirty
                ? "You have unsaved changes."
                : state.status === "saved" && (
                    <span className="flex items-center gap-1.5 text-success">
                      <CheckCircle2 aria-hidden className="size-4" />
                      Saved. The public pages are updated.
                    </span>
                  )}
          </p>
          {publicUrl && (
            <Link
              href={publicUrl}
              target="_blank"
              className="flex items-center gap-1.5 type-label-lg text-primary focus-ring hover:underline"
            >
              View live page
              <ExternalLink aria-hidden className="size-4" />
            </Link>
          )}
        </div>
      </aside>
    </form>
  );
}

function Card({
  title,
  description,
  error,
  children,
}: {
  title: string;
  description?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-5 sm:p-6">
      <header className="flex flex-col gap-1">
        <h2 className="type-title-lg text-on-surface">{title}</h2>
        {description && <p className="type-body-sm text-on-surface-variant">{description}</p>}
        {error && <p className="type-body-sm text-error">{error}</p>}
      </header>
      {children}
    </section>
  );
}

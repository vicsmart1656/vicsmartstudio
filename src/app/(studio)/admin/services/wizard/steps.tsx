"use client";

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleAlert,
  Film,
  ImageIcon,
  Plus,
  Trash2,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox, SelectField, Switch, TextArea, TextField } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import {
  LIMITS,
  STEPS,
  SUBCATEGORIES,
  TIERS,
  enabledTiers,
  stepIssues,
  type FieldErrors,
  type ServiceInput,
  type StepKey,
  type Tier,
} from "@/lib/service-schema";
import { TagInput } from "./tag-input";

export type StepProps = {
  form: ServiceInput;
  set: <K extends keyof ServiceInput>(key: K, value: ServiceInput[K]) => void;
  err: (key: string) => string | undefined;
};

const tierLabel: Record<Tier, string> = {
  BASIC: "Basic",
  STANDARD: "Standard",
  PREMIUM: "Premium",
};

/* -------------------------------------------------------------- 1 · Overview */

export function OverviewStep({
  form,
  set,
  err,
  onSlugEdit,
}: StepProps & { onSlugEdit: () => void }) {
  return (
    <Section title="Overview" description="How clients find this service.">
      <TextArea
        label="Service title"
        rows={2}
        maxLength={90}
        placeholder="I will edit high-retention YouTube videos with motion graphics"
        hint={`Tip: start with “I will…” and say exactly what you deliver. ${String(form.title).length}/90`}
        value={form.title}
        onChange={(e) => set("title", e.target.value.replace(/\n/g, " "))}
        error={err("title")}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Category"
          value={form.category}
          onChange={(e) => {
            set("category", e.target.value as ServiceInput["category"]);
            set("subcategory", "");
          }}
          options={[
            { value: "PRODUCTION", label: "Production" },
            { value: "GROWTH_SEO", label: "Growth & SEO" },
            { value: "MANAGEMENT", label: "Management" },
          ]}
        />
        <SelectField
          label="Subcategory"
          value={form.subcategory}
          placeholder="Select a subcategory"
          onChange={(e) => set("subcategory", e.target.value)}
          options={SUBCATEGORIES[form.category].map((s) => ({ value: s, label: s }))}
          error={err("subcategory")}
        />
      </div>
      <TagInput
        label="Search tags"
        hint="Words clients would type to find this. Press Enter after each."
        value={form.tags}
        onChange={(t) => set("tags", t)}
        error={err("tags")}
        max={LIMITS.tags}
        maxLength={LIMITS.tagLength}
      />
      <TextField
        label="Page URL"
        value={form.slug}
        onChange={(e) => {
          onSlugEdit();
          set("slug", e.target.value.toLowerCase());
        }}
        error={err("slug")}
        maxLength={80}
        hint={
          <>
            vicsmart.studio/services/<strong>{form.slug || "…"}</strong>
            {form.id && " · Changing this breaks links people already have."}
          </>
        }
      />
    </Section>
  );
}

/* --------------------------------------------------------------- 2 · Pricing */

export function PricingStep({ form, set, err }: StepProps) {
  const tiers = enabledTiers(form);
  const cols = tiers.length;
  const monthly = form.billing === "MONTHLY";

  const setPkg = (i: number, patch: Partial<ServiceInput["packages"][number]>) =>
    set(
      "packages",
      form.packages.map((p, j) => (j === i ? { ...p, ...patch } : p)),
    );
  const setFeature = (i: number, patch: Partial<ServiceInput["features"][number]>) =>
    set(
      "features",
      form.features.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    );

  const grid =
    cols === 3
      ? "grid-cols-[14rem_repeat(3,minmax(10.5rem,1fr))]"
      : "grid-cols-[14rem_minmax(14rem,1fr)]";
  return (
    <Section
      title="Scope & Pricing"
      description="Set up your packages. Clients compare them side by side."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Billing"
          value={form.billing}
          onChange={(e) => set("billing", e.target.value as ServiceInput["billing"])}
          options={[
            { value: "ONE_TIME", label: "One-time order" },
            { value: "MONTHLY", label: "Monthly retainer" },
          ]}
        />
        <div className="flex items-end">
          <Switch
            className="w-full rounded-base border border-outline-variant px-3 py-2.5"
            label="Offer 3 packages"
            description="Basic, Standard and Premium"
            checked={form.multiTier}
            onChange={(e) => set("multiTier", e.target.checked)}
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-outline-variant">
        <div className={cn("min-w-fit", cols === 3 ? "min-w-[46rem]" : "")}>
          <div className={cn("grid border-b border-outline-variant bg-surface-container", grid)}>
            <div className="px-3 py-3" />
            {tiers.map((t) => (
              <div
                key={t}
                className="border-l border-outline-variant px-3 py-3 type-title-md text-on-surface"
              >
                {tierLabel[t]}
              </div>
            ))}
          </div>

          <PriceRow grid={grid} label="Name">
            {tiers.map((t) => {
              const i = TIERS.indexOf(t);
              return (
                <PriceCell key={t}>
                  <TextField
                    label={`${tierLabel[t]} package name`}
                    hideLabel
                    placeholder="e.g. Single Video Edit"
                    value={form.packages[i].title}
                    onChange={(e) => setPkg(i, { title: e.target.value })}
                    error={err(`packages.${i}.title`)}
                    maxLength={60}
                  />
                </PriceCell>
              );
            })}
          </PriceRow>
          <PriceRow grid={grid} label="Describe the details">
            {tiers.map((t) => {
              const i = TIERS.indexOf(t);
              return (
                <PriceCell key={t}>
                  <TextArea
                    label={`${tierLabel[t]} description`}
                    hideLabel
                    rows={3}
                    placeholder="What this package covers"
                    value={form.packages[i].description}
                    onChange={(e) => setPkg(i, { description: e.target.value })}
                    error={err(`packages.${i}.description`)}
                    maxLength={200}
                  />
                </PriceCell>
              );
            })}
          </PriceRow>
          <PriceRow grid={grid} label="Delivery time">
            {tiers.map((t) => {
              const i = TIERS.indexOf(t);
              return (
                <PriceCell key={t}>
                  <div className="flex flex-col gap-2">
                    <TextField
                      label={`${tierLabel[t]} delivery amount`}
                      hideLabel
                      type="number"
                      min={1}
                      value={String(form.packages[i].deliveryValue)}
                      onChange={(e) => setPkg(i, { deliveryValue: e.target.value })}
                      error={err(`packages.${i}.deliveryValue`)}
                    />
                    <SelectField
                      label={`${tierLabel[t]} delivery unit`}
                      hideLabel
                      value={form.packages[i].deliveryUnit}
                      onChange={(e) =>
                        setPkg(i, {
                          deliveryUnit: e.target
                            .value as ServiceInput["packages"][number]["deliveryUnit"],
                        })
                      }
                      options={[
                        { value: "HOURS", label: "Hours" },
                        { value: "DAYS", label: "Days" },
                        { value: "MONTHS", label: "Months" },
                      ]}
                    />
                  </div>
                </PriceCell>
              );
            })}
          </PriceRow>
          <PriceRow grid={grid} label="Revisions">
            {tiers.map((t) => {
              const i = TIERS.indexOf(t);
              return (
                <PriceCell key={t}>
                  <TextField
                    label={`${tierLabel[t]} revisions`}
                    hideLabel
                    type="number"
                    min={0}
                    max={20}
                    value={String(form.packages[i].revisionLimit)}
                    onChange={(e) => setPkg(i, { revisionLimit: e.target.value })}
                    error={err(`packages.${i}.revisionLimit`)}
                  />
                </PriceCell>
              );
            })}
          </PriceRow>

          {form.features.map((f, fi) => (
            <PriceRow
              grid={grid}
              key={fi}
              label={
                <div className="flex w-full items-start gap-1">
                  <TextField
                    label={`Included item ${fi + 1}`}
                    hideLabel
                    placeholder="e.g. 4K export"
                    className="flex-1"
                    value={f.label}
                    onChange={(e) => setFeature(fi, { label: e.target.value })}
                    error={err(`features.${fi}.label`)}
                    maxLength={80}
                  />
                  <IconButton
                    label={`Remove included item ${fi + 1}`}
                    size="sm"
                    className="mt-1.5"
                    onClick={() =>
                      set(
                        "features",
                        form.features.filter((_, j) => j !== fi),
                      )
                    }
                  >
                    <Trash2 aria-hidden className="size-4 text-error" />
                  </IconButton>
                </div>
              }
            >
              {tiers.map((t) => (
                <PriceCell key={t}>
                  <label className="flex h-11 cursor-pointer items-center gap-2 type-body-sm text-on-surface-variant">
                    <input
                      type="checkbox"
                      className="size-4.5 accent-primary focus-ring"
                      checked={f.tiers.includes(t)}
                      onChange={(e) =>
                        setFeature(fi, {
                          tiers: e.target.checked
                            ? [...f.tiers, t]
                            : f.tiers.filter((x) => x !== t),
                        })
                      }
                    />
                    <span>
                      Included in {tierLabel[t]}
                      <span className="sr-only">: {f.label || `item ${fi + 1}`}</span>
                    </span>
                  </label>
                </PriceCell>
              ))}
            </PriceRow>
          ))}
          <div className={cn("grid border-b border-outline-variant", grid)}>
            <div className="col-span-full px-3 py-2">
              <Button
                variant="ghost"
                size="sm"
                leadingIcon={<Plus aria-hidden className="size-4" />}
                disabled={form.features.length >= LIMITS.features}
                onClick={() =>
                  set("features", [...form.features, { label: "", tiers: [...tiers] }])
                }
              >
                Add an included item
              </Button>
            </div>
          </div>

          <PriceRow grid={grid} label={monthly ? "Price / month" : "Price"}>
            {tiers.map((t) => {
              const i = TIERS.indexOf(t);
              return (
                <PriceCell key={t}>
                  <TextField
                    label={`${tierLabel[t]} price in USD`}
                    hideLabel
                    inputMode="decimal"
                    placeholder="0"
                    leadingIcon={<span className="text-[15px]">$</span>}
                    value={form.packages[i].price}
                    onChange={(e) => setPkg(i, { price: e.target.value })}
                    error={err(`packages.${i}.price`)}
                  />
                </PriceCell>
              );
            })}
          </PriceRow>
        </div>
      </div>
      {err("features") && <p className="type-body-sm text-error">{err("features")}</p>}
    </Section>
  );
}

/* ---------------------------------------------------- 3 · Description & FAQ */

export function DescriptionStep({ form, set, err }: StepProps) {
  const setFaq = (i: number, patch: Partial<ServiceInput["faqs"][number]>) =>
    set(
      "faqs",
      form.faqs.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    );
  return (
    <>
      <Section
        title="Description"
        description="Briefly describe the service. Clients read this before ordering."
      >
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
          hint={`First paragraph of “About this service”. ${String(form.summary).length}/400`}
          rows={3}
          value={form.summary}
          onChange={(e) => set("summary", e.target.value)}
          error={err("summary")}
          maxLength={400}
        />
        <TextArea
          label="Full description"
          optional
          hint={`Leave a blank line between paragraphs. ${String(form.description).length}/5000`}
          rows={9}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          error={err("description")}
          maxLength={5000}
        />
      </Section>

      <Section
        title="Frequently Asked Questions"
        description="Answer the questions clients ask most often."
        error={err("faqs")}
      >
        {form.faqs.length === 0 && (
          <p className="type-body-sm text-on-surface-variant">No questions yet.</p>
        )}
        <ol className="flex flex-col gap-3">
          {form.faqs.map((f, i) => (
            <ListCard
              key={i}
              index={i}
              count={form.faqs.length}
              noun="question"
              onMove={(d) => set("faqs", move(form.faqs, i, d))}
              onRemove={() =>
                set(
                  "faqs",
                  form.faqs.filter((_, j) => j !== i),
                )
              }
            >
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
            </ListCard>
          ))}
        </ol>
        <Button
          variant="secondary"
          className="self-start"
          leadingIcon={<Plus aria-hidden className="size-4" />}
          disabled={form.faqs.length >= LIMITS.faqs}
          onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}
        >
          Add FAQ
        </Button>
      </Section>

      <Section title="Search engines" description="Optional. Defaults to the title and summary.">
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
      </Section>
    </>
  );
}

/* ---------------------------------------------------------- 4 · Requirements */

export function RequirementsStep({ form, set, err }: StepProps) {
  const setReq = (i: number, patch: Partial<ServiceInput["requirements"][number]>) =>
    set(
      "requirements",
      form.requirements.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    );
  return (
    <Section
      title="Get all the information you need from clients"
      description="Clients answer these when they order, so you can start right away."
      error={err("requirements")}
    >
      {form.requirements.length === 0 && (
        <p className="rounded-md border border-dashed border-outline-variant px-4 py-6 text-center type-body-sm text-on-surface-variant">
          No questions yet. Add things like “Link to your raw footage” or “Your channel URL”.
        </p>
      )}
      <ol className="flex flex-col gap-3">
        {form.requirements.map((r, i) => (
          <ListCard
            key={i}
            index={i}
            count={form.requirements.length}
            noun="question"
            onMove={(d) => set("requirements", move(form.requirements, i, d))}
            onRemove={() =>
              set(
                "requirements",
                form.requirements.filter((_, j) => j !== i),
              )
            }
          >
            <TextArea
              label="Question for the client"
              rows={2}
              value={r.question}
              onChange={(e) => setReq(i, { question: e.target.value })}
              error={err(`requirements.${i}.question`)}
              maxLength={200}
            />
            <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
              <SelectField
                label="Answer type"
                value={r.type}
                onChange={(e) =>
                  setReq(i, {
                    type: e.target.value as ServiceInput["requirements"][number]["type"],
                    options: r.options.length ? r.options : ["", ""],
                  })
                }
                options={[
                  { value: "TEXT", label: "Free text" },
                  { value: "MULTIPLE_CHOICE", label: "Multiple choice" },
                ]}
              />
              <Checkbox
                label="Answer is required"
                checked={r.required}
                onChange={(e) => setReq(i, { required: e.target.checked })}
                className="pb-3"
              />
            </div>
            {r.type === "MULTIPLE_CHOICE" && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 type-label-lg text-on-surface">Choices</legend>
                {r.options.map((o, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <TextField
                      label={`Choice ${oi + 1}`}
                      hideLabel
                      className="flex-1"
                      placeholder={`Choice ${oi + 1}`}
                      value={o}
                      maxLength={80}
                      onChange={(e) =>
                        setReq(i, {
                          options: r.options.map((x, k) => (k === oi ? e.target.value : x)),
                        })
                      }
                    />
                    <IconButton
                      label={`Remove choice ${oi + 1}`}
                      size="sm"
                      onClick={() => setReq(i, { options: r.options.filter((_, k) => k !== oi) })}
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </IconButton>
                  </div>
                ))}
                {err(`requirements.${i}.options`) && (
                  <p className="type-body-sm text-error">{err(`requirements.${i}.options`)}</p>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  leadingIcon={<Plus aria-hidden className="size-4" />}
                  disabled={r.options.length >= LIMITS.options}
                  onClick={() => setReq(i, { options: [...r.options, ""] })}
                >
                  Add choice
                </Button>
              </fieldset>
            )}
          </ListCard>
        ))}
      </ol>
      <Button
        variant="secondary"
        className="self-start"
        leadingIcon={<Plus aria-hidden className="size-4" />}
        disabled={form.requirements.length >= LIMITS.requirements}
        onClick={() =>
          set("requirements", [
            ...form.requirements,
            { question: "", type: "TEXT", options: [], required: true },
          ])
        }
      >
        Add new question
      </Button>
    </Section>
  );
}

/* --------------------------------------------------------------- 5 · Gallery */

export function GalleryStep({ form, set, err }: StepProps) {
  const setMedia = (i: number, patch: Partial<ServiceInput["media"][number]>) =>
    set(
      "media",
      form.media.map((m, j) => (j === i ? { ...m, ...patch } : m)),
    );
  return (
    <>
      <Section
        title="Showcase your work"
        description="A strong cover makes the card stand out. Direct uploads arrive with file storage; for now paste links to images or videos you own."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_14rem]">
          <div className="flex flex-col gap-4">
            <TextField
              label="Cover image link"
              optional
              placeholder="https://… or /images/services/editing.webp"
              value={form.coverImageUrl}
              onChange={(e) => set("coverImageUrl", e.target.value)}
              error={err("coverImageUrl")}
              hint="16:9, at least 1280×720."
            />
            <TextField
              label="Cover description (alt text)"
              optional
              value={form.coverImageAlt}
              onChange={(e) => set("coverImageAlt", e.target.value)}
              error={err("coverImageAlt")}
              maxLength={160}
            />
          </div>
          <Preview url={form.coverImageUrl} kind="IMAGE" label="Cover preview" />
        </div>
      </Section>

      <Section
        title="More images & video"
        description={`Up to ${LIMITS.gallery} extra items, shown under the cover.`}
      >
        <ol className="flex flex-col gap-3">
          {form.media.map((m, i) => (
            <ListCard
              key={i}
              index={i}
              count={form.media.length}
              noun="item"
              onMove={(d) => set("media", move(form.media, i, d))}
              onRemove={() =>
                set(
                  "media",
                  form.media.filter((_, j) => j !== i),
                )
              }
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_10rem]">
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-[9rem_1fr] gap-3">
                    <SelectField
                      label="Type"
                      value={m.kind}
                      onChange={(e) => setMedia(i, { kind: e.target.value as "IMAGE" | "VIDEO" })}
                      options={[
                        { value: "IMAGE", label: "Image" },
                        { value: "VIDEO", label: "Video" },
                      ]}
                    />
                    <TextField
                      label="Link"
                      placeholder={m.kind === "VIDEO" ? "https://….mp4" : "https://….webp"}
                      value={m.url}
                      onChange={(e) => setMedia(i, { url: e.target.value })}
                      error={err(`media.${i}.url`)}
                    />
                  </div>
                  <TextField
                    label={m.kind === "VIDEO" ? "Caption" : "Description (alt text)"}
                    optional={m.kind === "VIDEO"}
                    value={m.alt}
                    onChange={(e) => setMedia(i, { alt: e.target.value })}
                    error={err(`media.${i}.alt`)}
                    maxLength={160}
                  />
                </div>
                <Preview url={m.url} kind={m.kind} label={`Item ${i + 1} preview`} />
              </div>
            </ListCard>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            leadingIcon={<ImageIcon aria-hidden className="size-4" />}
            disabled={form.media.length >= LIMITS.gallery}
            onClick={() => set("media", [...form.media, { kind: "IMAGE", url: "", alt: "" }])}
          >
            Add image
          </Button>
          <Button
            variant="secondary"
            leadingIcon={<Film aria-hidden className="size-4" />}
            disabled={
              form.media.length >= LIMITS.gallery || form.media.some((m) => m.kind === "VIDEO")
            }
            onClick={() => set("media", [...form.media, { kind: "VIDEO", url: "", alt: "" }])}
          >
            Add video
          </Button>
        </div>
      </Section>
    </>
  );
}

/* --------------------------------------------------------------- 6 · Publish */

export function PublishStep({
  form,
  goTo,
  publicUrl,
}: {
  form: ServiceInput;
  goTo: (s: StepKey) => void;
  publicUrl: string | null;
}) {
  const checks = STEPS.filter((s) => s.key !== "publish").map((s) => ({
    ...s,
    issues: Object.values(stepIssues(form, s.key)),
  }));
  const ready = checks.every((c) => c.issues.length === 0);
  const live = form.status === "ACTIVE";

  return (
    <Section
      title={live ? "This service is live" : ready ? "Almost there…" : "A few things left"}
      description={
        live
          ? "Clients can find and order it. Changes you save go live immediately."
          : ready
            ? "Everything's in place. Publish to show it on the Services page."
            : "Finish these before publishing. You can save a draft any time."
      }
    >
      <ul className="flex flex-col divide-y divide-outline-variant rounded-md border border-outline-variant">
        {checks.map((c, i) => (
          <li key={c.key} className="flex items-start justify-between gap-4 px-4 py-3">
            <div className="flex items-start gap-3">
              {c.issues.length === 0 ? (
                <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
              ) : (
                <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
              )}
              <div>
                <p className="type-title-md text-on-surface">
                  {i + 1}. {c.label}
                  <span className="sr-only">
                    {c.issues.length ? ": needs attention" : ": complete"}
                  </span>
                </p>
                {c.issues.length > 0 && (
                  <ul className="mt-0.5 type-body-sm text-on-surface-variant">
                    {[...new Set(c.issues)].map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
                {c.key === "gallery" && c.issues.length === 0 && !form.coverImageUrl && (
                  <p className="mt-0.5 type-body-sm text-on-surface-variant">
                    No cover yet: a styled placeholder will be shown.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => goTo(c.key)}
              className="shrink-0 rounded-sm type-label-lg text-primary focus-ring hover:underline"
            >
              {c.issues.length ? "Fix" : "Edit"}
              <span className="sr-only"> {c.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {publicUrl && (
        <a
          href={publicUrl}
          target="_blank"
          rel="noreferrer"
          className="self-start type-label-lg text-primary focus-ring hover:underline"
        >
          View live page ↗
        </a>
      )}
    </Section>
  );
}

/* ---------------------------------------------------------------- helpers */

function PriceRow({
  grid,
  label,
  children,
}: {
  grid: string;
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid border-b border-outline-variant last:border-b-0", grid)}>
      <div className="flex items-start bg-surface-container-low px-3 py-3 type-label-lg text-on-surface">
        {label}
      </div>
      {children}
    </div>
  );
}

function PriceCell({ children }: { children: React.ReactNode }) {
  return <div className="border-l border-outline-variant px-3 py-3">{children}</div>;
}

function move<T>(list: T[], i: number, d: -1 | 1) {
  const next = [...list];
  [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
}

export function Section({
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

function ListCard({
  index,
  count,
  noun,
  onMove,
  onRemove,
  children,
}: {
  index: number;
  count: number;
  noun: string;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const n = index + 1;
  return (
    <li className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-lowest p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="type-label-md text-on-surface-variant capitalize">
          {noun} {n}
        </span>
        <div className="flex gap-1">
          <IconButton
            label={`Move ${noun} ${n} up`}
            size="sm"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp aria-hidden className="size-4" />
          </IconButton>
          <IconButton
            label={`Move ${noun} ${n} down`}
            size="sm"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown aria-hidden className="size-4" />
          </IconButton>
          <IconButton label={`Remove ${noun} ${n}`} size="sm" onClick={onRemove}>
            <Trash2 aria-hidden className="size-4 text-error" />
          </IconButton>
        </div>
      </div>
      {children}
    </li>
  );
}

function Preview({ url, kind, label }: { url: string; kind: "IMAGE" | "VIDEO"; label: string }) {
  const ok = url.startsWith("/") || url.startsWith("https://");
  return (
    <div
      aria-label={label}
      role="img"
      className="relative grid aspect-video place-items-center overflow-hidden rounded-md border border-outline-variant bg-surface-container-low text-on-surface-variant"
    >
      {ok && kind === "IMAGE" ? (
        // eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary admin-supplied URL
        <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
      ) : ok && kind === "VIDEO" ? (
        <video src={url} muted playsInline className="absolute inset-0 size-full object-cover" />
      ) : kind === "VIDEO" ? (
        <Film aria-hidden className="size-6" />
      ) : (
        <ImageIcon aria-hidden className="size-6" />
      )}
    </div>
  );
}

export type { FieldErrors };

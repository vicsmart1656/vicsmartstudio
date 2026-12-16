"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Lightbulb, Rocket, Save } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  STEPS,
  publishIssues,
  slugify,
  stepIssues,
  stepOf,
  type FieldErrors,
  type ServiceInput,
  type StepKey,
} from "@/lib/service-schema";
import { saveService } from "../actions";
import {
  DescriptionStep,
  GalleryStep,
  OverviewStep,
  PricingStep,
  PublishStep,
  RequirementsStep,
} from "./steps";

type Status = ServiceInput["status"];

const tips: Record<StepKey, { title: string; body: string[] }> = {
  overview: {
    title: "Write a title that sells",
    body: [
      "Lead with the outcome: “I will edit high-retention YouTube videos…”.",
      "Pick the subcategory clients would browse.",
      "Tags power the Services search. Use the words clients type.",
    ],
  },
  pricing: {
    title: "Packages clients can compare",
    body: [
      "Three tiers make the middle one the easy choice.",
      "Each included item is a row: tick the tiers that get it.",
      "Prices are in US dollars, before any payment fees.",
    ],
  },
  description: {
    title: "Answer before they ask",
    body: [
      "The summary is the first thing read on the page.",
      "FAQs cut back-and-forth: files, turnaround, revisions.",
    ],
  },
  requirements: {
    title: "Start work without chasing",
    body: [
      "Ask for links to footage, channel URL, style references.",
      "Mark questions required only when you can't start without them.",
    ],
  },
  gallery: {
    title: "Show, don't tell",
    body: [
      "Use work you own the rights to.",
      "Describe every image so screen-reader users get it too.",
    ],
  },
  publish: {
    title: "Ready when you are",
    body: [
      "A draft is invisible to clients.",
      "Pausing hides a live service without losing anything.",
    ],
  },
};

export function ServiceWizard({
  initial,
  initialStep,
  publicUrl,
  justCreated = false,
}: {
  initial: ServiceInput;
  initialStep: StepKey;
  publicUrl: string | null;
  justCreated?: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ServiceInput>(initial);
  const [step, setStepState] = useState<StepKey>(initialStep);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(
    justCreated
      ? { tone: "success", text: "Draft saved. Keep going, it's saved as you continue." }
      : null,
  );
  const [pending, startTransition] = useTransition();
  const topRef = useRef<HTMLDivElement>(null);

  const json = JSON.stringify(form);
  const dirty = json !== baseline;
  const index = STEPS.findIndex((s) => s.key === step);
  const live = form.status === "ACTIVE";

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function goTo(next: StepKey) {
    setStepState(next);
    if (form.id) window.history.replaceState(null, "", `?step=${next}`);
    topRef.current?.scrollIntoView({ block: "start" });
  }

  function set<K extends keyof ServiceInput>(key: K, value: ServiceInput[K]) {
    setErrors((e) => (Object.keys(e).length ? {} : e));
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "title" && !slugTouched) next.slug = slugify(String(value));
      return next;
    });
  }

  function showErrors(e: FieldErrors, text: string) {
    setErrors(e);
    setNotice({ tone: "error", text });
    const first = Object.keys(e)[0];
    if (first) goTo(stepOf(first));
    topRef.current?.focus();
  }

  /** Save, optionally enforcing the current step, then move to `next`. */
  function save({ enforce, status, next }: { enforce?: StepKey; status?: Status; next?: StepKey }) {
    const payload: ServiceInput = { ...form, status: status ?? form.status };
    const local =
      payload.status === "ACTIVE"
        ? publishIssues(payload)
        : enforce
          ? stepIssues(payload, enforce)
          : {};
    if (Object.keys(local).length) {
      showErrors(
        local,
        payload.status === "ACTIVE"
          ? "Finish the highlighted steps before this service can be live."
          : "A few fields on this step need attention.",
      );
      return;
    }

    startTransition(async () => {
      const r = await saveService(payload, enforce);
      if (!r.ok) {
        showErrors(r.errors, r.message);
        return;
      }
      setErrors({});
      const saved = { ...payload, id: r.id };
      setForm(saved);
      setBaseline(JSON.stringify(saved));
      if (!form.id) {
        // First save: move to the service's own URL so reloads keep the work.
        router.replace(`/admin/services/${r.id}?step=${next ?? step}&created=1`);
        return;
      }
      setNotice({
        tone: "success",
        text:
          status === "ACTIVE" && !live
            ? "Published. It's now on the Services page."
            : status === "PAUSED"
              ? "Unpublished. Clients can't see it until you publish again."
              : r.status === "ACTIVE"
                ? "Saved. The live page is updated."
                : "Draft saved.",
      });
      if (next) goTo(next);
      router.refresh();
    });
  }

  const nextStep = STEPS[index + 1]?.key;
  const prevStep = STEPS[index - 1]?.key;

  return (
    <div className="flex flex-col gap-6">
      {/* Progress */}
      <nav aria-label="Service setup steps" className="overflow-x-auto">
        <ol className="flex min-w-max items-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-4 py-3">
          {STEPS.map((s, i) => {
            const current = s.key === step;
            // Ticks appear once the service exists, so untouched optional steps don't look "done".
            const done =
              Boolean(form.id) &&
              s.key !== "publish" &&
              Object.keys(stepIssues(form, s.key)).length === 0;
            return (
              <li key={s.key} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="h-px w-6 bg-outline-variant" />}
                <button
                  type="button"
                  onClick={() => goTo(s.key)}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full py-1 pr-3 pl-1 type-label-lg focus-ring transition-colors",
                    current
                      ? "bg-primary-container/40 text-primary"
                      : "text-on-surface-variant hover:text-on-surface",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 place-items-center rounded-full text-[12px] font-semibold",
                      current
                        ? "bg-primary text-on-primary"
                        : done
                          ? "bg-success text-white"
                          : "bg-surface-container-high text-on-surface-variant",
                    )}
                  >
                    {done && !current ? <Check aria-hidden className="size-3.5" /> : i + 1}
                  </span>
                  {s.label}
                  {done && !current && <span className="sr-only">(complete)</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <div ref={topRef} tabIndex={-1} className="scroll-mt-24 outline-none">
            {notice && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}
          </div>

          {step === "overview" && (
            <OverviewStep
              form={form}
              set={set}
              err={(k) => errors[k]}
              onSlugEdit={() => setSlugTouched(true)}
            />
          )}
          {step === "pricing" && <PricingStep form={form} set={set} err={(k) => errors[k]} />}
          {step === "description" && (
            <DescriptionStep form={form} set={set} err={(k) => errors[k]} />
          )}
          {step === "requirements" && (
            <RequirementsStep form={form} set={set} err={(k) => errors[k]} />
          )}
          {step === "gallery" && <GalleryStep form={form} set={set} err={(k) => errors[k]} />}
          {step === "publish" && <PublishStep form={form} goTo={goTo} publicUrl={publicUrl} />}

          {/* Actions */}
          <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant bg-surface/95 px-1 py-4 backdrop-blur">
            <div className="flex items-center gap-3">
              {prevStep && (
                <Button
                  variant="ghost"
                  onClick={() => goTo(prevStep)}
                  leadingIcon={<ArrowLeft aria-hidden className="size-4" />}
                >
                  Back
                </Button>
              )}
              <span role="status" className="type-body-sm text-on-surface-variant">
                {pending
                  ? "Saving…"
                  : dirty
                    ? "Unsaved changes"
                    : form.id
                      ? "All changes saved"
                      : ""}
              </span>
            </div>

            {step !== "publish" ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => save({})}
                  leadingIcon={<Save aria-hidden className="size-4" />}
                >
                  {live ? "Save" : "Save draft"}
                </Button>
                <Button
                  loading={pending}
                  onClick={() => save({ enforce: step, next: nextStep })}
                  trailingIcon={<ArrowRight aria-hidden className="size-4" />}
                >
                  Save &amp; Continue
                </Button>
              </div>
            ) : live ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => save({ status: "PAUSED" })}
                >
                  Unpublish
                </Button>
                <Button
                  loading={pending}
                  onClick={() => save({})}
                  leadingIcon={<Save aria-hidden className="size-4" />}
                >
                  Save changes
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => save({ status: form.status === "PAUSED" ? "PAUSED" : "DRAFT" })}
                >
                  Save as draft
                </Button>
                <Button
                  loading={pending}
                  onClick={() => save({ status: "ACTIVE" })}
                  leadingIcon={<Rocket aria-hidden className="size-4" />}
                >
                  Publish service
                </Button>
              </div>
            )}
          </div>
        </div>

        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-lowest p-5">
            <p className="flex items-center gap-2 type-title-md text-on-surface">
              <Lightbulb aria-hidden className="size-5 text-warning" />
              {tips[step].title}
            </p>
            <ul className="flex list-disc flex-col gap-2 pl-5 type-body-sm text-on-surface-variant">
              {tips[step].body.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

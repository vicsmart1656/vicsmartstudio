"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { reviewClient } from "../actions";

/** Studio: rate the client after a completed order. The review shows on their profile. */
export function ReviewForm({
  orderId,
  clientName,
  initial,
}: {
  orderId: string;
  clientName: string;
  initial: { rating: number; comment: string } | null;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string }>();
  const [pending, start] = useTransition();
  const first = clientName.split(" ")[0];
  const shown = hover || rating;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await reviewClient(orderId, rating, comment);
          setStatus(
            res.ok
              ? {
                  tone: "success",
                  text: initial ? "Review updated." : `Review posted to ${first}'s profile.`,
                }
              : { tone: "error", text: res.error ?? "Couldn't save the review." },
          );
        });
      }}
      className="flex flex-col gap-4"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 type-label-lg text-on-surface">
          How was working with {first}?
        </legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="peer sr-only"
              />
              <span className="sr-only">
                {n} {n === 1 ? "star" : "stars"}
              </span>
              <Star
                aria-hidden
                className={cn(
                  "size-7 rounded-sm transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary",
                  n <= shown ? "fill-warning text-warning" : "text-outline",
                )}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea
        label="Your review"
        rows={4}
        maxLength={1000}
        hint={`Shown on ${first}'s profile. Keep it about the collaboration: communication, clear briefs, feedback.`}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
      <div>
        <Button type="submit" loading={pending} disabled={!rating || comment.trim().length < 10}>
          {initial ? "Update review" : "Post review"}
        </Button>
      </div>
    </form>
  );
}

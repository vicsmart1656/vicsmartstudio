"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Mail, RotateCcwKey } from "lucide-react";
import { AuthDivider } from "@/components/auth/auth-shell";
import { FormAlert, PasswordField, TextLink } from "@/components/auth/fields";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";

type Errors = Partial<Record<"name" | "email" | "password" | "confirm" | "terms", string>>;

function validate(v: {
  name: string;
  email: string;
  password: string;
  confirm: string;
  terms: boolean;
}): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Enter your full name.";
  else if (v.name.trim().length > 100) e.name = "Use 100 characters or fewer.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (v.password.length < 8) e.password = "Use at least 8 characters.";
  else if (v.password.length > 128) e.password = "Use 128 characters or fewer.";
  if (v.confirm !== v.password) e.confirm = "Passwords don't match.";
  if (!v.terms) e.terms = "Accept the Terms and Privacy Policy to create an account.";
  return e;
}

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const nextParam = params.get("next");
  const next =
    nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/portal/dashboard";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    terms: false,
    marketing: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    const email = form.email.trim().toLowerCase();
    const { error } = await authClient.signUp.email({
      name: form.name.trim(),
      email,
      password: form.password,
      marketingOptIn: form.marketing,
    });
    setLoading(false);

    // An existing email is treated like success so the form never reveals who has an account.
    if (
      error &&
      error.code !== "USER_ALREADY_EXISTS" &&
      error.code !== "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
    ) {
      setFormError(authErrorMessage(error));
      return;
    }
    router.push(
      `/verify-email?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`,
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
          <GoogleButton callbackURL={next} />
          <AuthDivider>or sign up with email</AuthDivider>
        </>
      )}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="Jordan Taylor"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          error={errors.name}
          required
        />
        <TextField
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@channel.com"
          leadingIcon={<Mail />}
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          error={errors.email}
          required
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          error={errors.password}
          hint="At least 8 characters. A short phrase is easier to remember."
          required
        />
        <PasswordField
          label="Confirm password"
          name="confirm"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          icon={<RotateCcwKey />}
          value={form.confirm}
          onChange={(e) => set("confirm", e.target.value)}
          error={errors.confirm}
          required
        />
        <Checkbox
          label={
            <>
              I agree to the VicSmart{" "}
              <TextLink href="/terms" target="_blank" className="type-body-md">
                Terms of Service
              </TextLink>{" "}
              and{" "}
              <TextLink href="/privacy" target="_blank" className="type-body-md">
                Privacy Policy
              </TextLink>
              .
            </>
          }
          checked={form.terms}
          onChange={(e) => set("terms", e.target.checked)}
          error={errors.terms}
          required
        />
        <Checkbox
          label="Send me occasional studio updates (optional)"
          checked={form.marketing}
          onChange={(e) => set("marketing", e.target.checked)}
        />
        <Button type="submit" size="lg" fullWidth loading={loading}>
          Create Free Account
        </Button>
      </form>
      <p className="text-center type-body-sm text-on-surface-variant">
        Already have an account? <TextLink href="/login">Sign in</TextLink>
      </p>
    </div>
  );
}

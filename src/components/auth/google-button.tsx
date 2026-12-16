"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { GoogleIcon } from "./fields";

export function GoogleButton({
  callbackURL,
  label = "Continue with Google",
}: {
  callbackURL: string;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="secondary"
      fullWidth
      size="lg"
      loading={loading}
      leadingIcon={<GoogleIcon />}
      className="border-outline-variant type-label-lg"
      onClick={async () => {
        setLoading(true);
        await authClient.signIn.social({ provider: "google", callbackURL });
        setLoading(false);
      }}
    >
      {label}
    </Button>
  );
}

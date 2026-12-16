"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function LogoutActions({ home }: { home: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <div className="mt-6 grid grid-cols-2 gap-2">
      <ButtonLink href={home} variant="secondary" size="lg" className="border-outline-variant">
        Stay Signed In
      </ButtonLink>
      <Button
        variant="danger"
        size="lg"
        loading={loading}
        leadingIcon={<LogOut aria-hidden className="size-4" />}
        onClick={async () => {
          setLoading(true);
          await authClient.signOut(); // revokes the session server-side
          router.replace("/login?notice=signed-out");
          router.refresh();
        }}
      >
        Yes, Log Out
      </Button>
    </div>
  );
}

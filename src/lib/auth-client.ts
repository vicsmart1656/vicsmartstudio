"use client";

import { createAuthClient } from "better-auth/react";
import { emailOTPClient, inferAdditionalFields, twoFactorClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

/** Browser-side auth client. All rules are still enforced on the server. */
export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields<typeof auth>(),
    emailOTPClient(),
    twoFactorClient({
      // Only admins have 2FA enabled; a second factor is always completed on /admin/2fa.
      // Runs outside React (no router available), so navigate with an absolute URL.
      onTwoFactorRedirect() {
        window.location.assign(new URL("/admin/2fa", window.location.origin).href);
      },
    }),
  ],
});

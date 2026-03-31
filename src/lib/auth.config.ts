import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth config — imported by middleware (no Prisma / Node.js deps).
 * The full config in auth.ts spreads this and adds adapter + providers + jwt callback.
 */
export const authConfig = {
  session: { strategy: "jwt" as const },
  pages: { signIn: "/login" },
  providers: [], // Configured in auth.ts
  callbacks: {
    // Edge-safe: copies JWT claims → session.user (no DB calls)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    session({ session, token }: { session: any; token: any }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.organizationId = token.organizationId;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

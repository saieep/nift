import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAuthSecret } from "@/lib/auth-secret";
import { resolveAuthRedirect } from "@/lib/public-origin";
import type { Role } from "@prisma/client";

declare module "next-auth" {
  interface User {
    firstName?: string;
    lastName?: string;
    roles?: Role[];
  }
  interface Session {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      roles: Role[];
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    firstName?: string;
    lastName?: string;
    roles?: Role[];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: getAuthSecret(),
  providers: [
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email || "")
          .trim()
          .toLowerCase();
        const password = String(credentials?.password || "");
        // Log outcome only — never log passwords or hashes.
        const logFail = (reason: string) => {
          console.warn(`[auth] credentials rejected reason=${reason} email=${email || "<empty>"}`);
        };
        if (!email) {
          logFail("empty_email");
          return null;
        }
        if (!email.endsWith("@nift.ac.in")) {
          logFail("email_domain");
          return null;
        }
        if (!password) {
          logFail("empty_password");
          return null;
        }
        try {
          const user = await prisma.user.findUnique({
            where: { email },
            include: { roles: true },
          });
          if (!user) {
            logFail("user_not_found");
            return null;
          }
          const ok = await bcrypt.compare(password, user.passwordHash);
          if (!ok) {
            logFail("bad_password");
            return null;
          }
          console.info(`[auth] credentials ok email=${email}`);
          return {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            roles: user.roles.map((r) => r.role),
          };
        } catch (err) {
          console.error("[auth] credentials db_error", err);
          return null;
        }
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.roles = user.roles;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.firstName = (token.firstName as string) || "";
        session.user.lastName = (token.lastName as string) || "";
        session.user.roles = (token.roles as Role[]) || [];
      }
      return session;
    },
    // Keep relative redirect targets relative so the browser stays on the
    // public Fly host even if Auth.js baseUrl was derived from localhost.
    async redirect({ url, baseUrl }) {
      return resolveAuthRedirect(url, baseUrl);
    },
  },
  trustHost: true,
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHORIZED");
  }
  return session.user;
}

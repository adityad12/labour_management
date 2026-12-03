// lib/auth.js
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import bcrypt from "bcryptjs";
import { normalizeEmail } from "@/lib/validation";

export const authOptions = {
  providers: [
    // 🔑 Credentials login
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          await dbConnect();

          // Make sure to select password explicitly (it has `select: false`).
          const user = await User.findOne({ email: normalizeEmail(credentials?.email) }).select("+password");

          if (!user) throw new Error("Invalid credentials");
          if (!user.isVerified) throw new Error("EmailNotVerified");
          if (!user.password) throw new Error("Invalid credentials"); // Google-only account

          const isValid = await bcrypt.compare(credentials.password, user.password);
          if (!isValid) throw new Error("Invalid credentials");

          return {
            id: user._id.toString(),
            name: `${user.firstName} ${user.lastName}`,
            email: user.email,
          };
        } catch (err) {
          console.error(err);
          return null;
        }
      },
    }),

    // 🔑 Google login
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user, account, profile }) {
      await dbConnect();

      // Case 1: Credentials login
      if (user && account?.provider === "credentials") {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        return token;
      }

      // Case 2: Google login
      if (account?.provider === "google" && profile?.email) {
        let existingUser = await User.findOne({ email: profile.email });
        if (!existingUser) {
          existingUser = await User.create({
            firstName: profile.given_name || profile.name?.split(" ")[0] || "",
            lastName: profile.family_name || profile.name?.split(" ")[1] || "",
            email: profile.email,
            isVerified: true,
            password: "", // Google login, no password
          });
        }

        token.id = existingUser._id.toString();
        token.name = `${existingUser.firstName} ${existingUser.lastName}`;
        token.email = existingUser.email;
      }

      return token;
    },

    async session({ session, token }) {
      session.user = {
        id: token.id,
        name: token.name,
        email: token.email,
      };
      return session;
    },
  },

  pages: {
    signIn: "/owner/login", // custom login page
  },

  debug: process.env.NODE_ENV === "development",
};

export default NextAuth(authOptions);

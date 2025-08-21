// lib/auth.js
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import bcrypt from "bcryptjs";

export const authOptions = {
  providers: [
    // Credentials login
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        await dbConnect();

        const user = await User.findOne({ email: credentials.email });
        if (!user) throw new Error("Invalid credentials");
        if (!user.isVerified) throw new Error("EmailNotVerified");

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) throw new Error("Invalid credentials");

        return {
          id: user._id.toString(), // ✅ store as string in JWT
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
        };
      },
    }),

    // Google login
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

      // Credentials login
      if (user) {
        token.id = user.id; // already string
        token.name = user.name;
        token.email = user.email;
        return token;
      }

      // Google login first-time or returning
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

        token.id = existingUser._id.toString(); // ✅ always string
        token.name = `${existingUser.firstName} ${existingUser.lastName}`;
        token.email = existingUser.email;
      }

      return token;
    },

    async session({ session, token }) {
      session.user = {
        id: token.id, // always MongoDB ObjectId string
        name: token.name,
        email: token.email,
      };
      return session;
    },
  },

  pages: {
    signIn: "/owner/login",
  },

  debug: process.env.NODE_ENV === "development",
};

export default NextAuth(authOptions);

'use client';

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import NavLinks from "@/app/components/NavLinks";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  if (status === "loading") {
    return (
      <header className="flex justify-between items-center px-6 py-4 shadow-md bg-white">
        <div className="text-2xl font-bold text-blue-700">FarmEasy</div>
        <div className="text-gray-500">Loading...</div>
      </header>
    );
  }

  return (
    <>
      {!session ? (
        <header className="flex justify-between items-center px-6 py-4 shadow-md bg-white">
          <Link href="/dashboard" className="text-2xl font-bold text-blue-700">
            FarmEasy
          </Link>
          <div className="flex items-center space-x-4">
            <Link
              href="/owner/login"
              className="px-4 py-2 border border-blue-700 rounded hover:bg-blue-700 hover:text-white transition"
            >
              Login
            </Link>
            <Link
              href="/owner/register"
              className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 transition"
            >
              Register
            </Link>
          </div>
        </header>
      ) : (
        <header className="bg-white shadow-md px-6 py-4">
          <div className="flex justify-between items-center">
            {/* Brand */}
            <Link href="/dashboard" className="text-2xl font-bold text-blue-700">
              FarmEasy
            </Link>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center justify-between w-full ml-6">
              <div className="flex items-center gap-6">
                <NavLinks />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-black font-medium">
                  Hello, {session.user.name || session.user.email}
                </span>
                <button
                  onClick={() => signOut()}
                  className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition"
                >
                  Logout
                </button>
              </div>
            </div>

            {/* Hamburger button (mobile) */}
            <button
              className="md:hidden text-blue-700 focus:outline-none ml-4"
              onClick={() => setIsOpen(!isOpen)}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {isOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>

          {/* Mobile Menu */}
          {isOpen && (
            <nav className="md:hidden text-black mt-2 flex flex-col gap-3 bg-gray-100 p-4 rounded-lg">
              <span className="font-medium">Hello, {session.user.name || session.user.email}</span>
              <NavLinks />
              <button
                onClick={() => signOut()}
                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition"
              >
                Logout
              </button>
            </nav>
          )}
        </header>
      )}
    </>
  );
}

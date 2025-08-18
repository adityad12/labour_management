//NavBar.js
'use client';

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import NavLinks from "@/app/components/NavLinks";
import { usePathname } from "next/navigation";
import React, { useEffect } from "react";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);
  

  if (status === "loading") {
    // Optional: prevent flicker while session loads
    return (
      <header className="flex justify-between items-center px-6 py-4 shadow-md bg-white">
        <div className="text-2xl font-bold text-blue-700">FarmEasy</div>
        <div>Loading...</div>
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
            <div className="space-x-4">
              <Link href="/owner/login" className="text-blue-700 font-medium">Login</Link>
              <Link href="/owner/register" className="text-blue-700 font-medium">Register</Link>
            </div>
        </header>
      ) : (
        <header className="bg-white shadow-md px-6 py-4">
                <div className="flex justify-between items-center">
                  {/* Brand */}
                  <Link href="/dashboard" className="text-2xl font-bold text-blue-700">
                    FarmEasy
                  </Link>
        
                  {/* Hamburger button (mobile) */}
                  <button
                    className="md:hidden text-blue-700 focus:outline-none"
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
        
                  {/* Desktop Menu */}
                  <nav className="hidden md:flex text-black space-x-6">
                    <NavLinks />
                  </nav>
                </div>
        
                {/* Mobile Menu */}
                {isOpen && (
                  <nav className="md:hidden text-black mt-2 flex flex-col gap-4 bg-gray-100 p-4 rounded-lg">
                    <NavLinks />
                  </nav>
                )}
              </header>
      )}
    </>
  );
}


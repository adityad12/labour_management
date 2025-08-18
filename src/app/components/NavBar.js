'use client';

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import NavLinks from "@/app/components/NavLinks";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const dropdownRef = useRef(null);

  useEffect(() => {
    setIsOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDeleteAccount = async () => {
    if (!confirm("Are you sure you want to delete your account? This action is irreversible.")) return;
    
    try {
      const res = await fetch("/api/owner/delete", { method: "DELETE", credentials: "include" });
      const data = await res.json();
      if (data.success) {
        alert("Account deleted successfully");
        signOut({ callbackUrl: '/' });
      } else {
        alert(data.error || "Failed to delete account");
      }
    } catch (err) {
      console.error(err);
      alert("Server error");
    }
  };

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
          <Link href="/dashboard" className="text-2xl font-bold text-blue-700">FarmEasy</Link>
          <div className="space-x-4">
            <Link href="/owner/login" className="text-blue-700 font-medium">Login</Link>
            <Link href="/owner/register" className="text-blue-700 font-medium">Register</Link>
          </div>
        </header>
      ) : (
        <header className="bg-white shadow-md px-6 py-4">
          <div className="flex justify-between items-center">
            {/* Brand */}
            <Link href="/dashboard" className="text-2xl font-bold text-blue-700">FarmEasy</Link>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center justify-between w-full ml-6">
              <div className="flex items-center gap-6">
                <NavLinks />
              </div>
              <div className="relative flex items-center gap-3">
                {/* Username Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="text-black font-medium px-4 py-2 rounded-lg hover:bg-gray-200 transition duration-200 shadow-sm"
                  >
                    {session.user.name || session.user.email}
                    <svg
                      className="w-4 h-4 inline ml-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50 overflow-hidden">
                      <Link
                        href="/archive"
                        className="block px-4 py-2 text-black hover:bg-gray-100 transition duration-150"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Archive
                      </Link>
                      <button
                        onClick={handleDeleteAccount}
                        className="w-full text-left px-4 py-2 text-red-600 hover:bg-gray-100 transition duration-150"
                      >
                        Delete Account
                      </button>
                    </div>
                  )}
                </div>

                {/* Logout always visible */}
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition duration-200"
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
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>
                )}
              </svg>
            </button>
          </div>

          {/* Mobile Menu */}
          {isOpen && (
            <nav className="md:hidden text-black mt-2 flex flex-col gap-3 bg-gray-100 p-4 rounded-lg">
              <span className="font-medium">{session.user.name || session.user.email}</span>
              <NavLinks />
              <Link href="/archive" className="text-black hover:text-blue-700">Archive</Link>
              <button
                onClick={handleDeleteAccount}
                className="text-black hover:text-blue-700 text-left"
              >
                Delete Account
              </button>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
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

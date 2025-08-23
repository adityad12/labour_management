"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import NavLinks from "@/app/components/NavLinks";
import { usePathname, useRouter } from "next/navigation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);

  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const dropdownRef = useRef(null);

  const handleLogout = async () => {
    setShowConfirm(false);
    await signOut({ callbackUrl: "/owner/login" });
  };

  useEffect(() => {
    setIsOpen(false);
    setDropdownOpen(false);
    setLoading(false); // stop spinner after navigation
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
    try {
      const res = await fetch("/api/owner/delete", {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        alert("Account deleted successfully");
        signOut({ callbackUrl: "/" });
      } else {
        alert(data.error || "Failed to delete account");
      }
    } catch (err) {
      console.error(err);
      alert("Server error");
    }
  };

  const handleChangePassword = () => {
    router.push("/owner/change-password");
    setDropdownOpen(false);
  };

  const handleEditDetails = () => {
    router.push("/owner/edit-details");
    setDropdownOpen(false);
  };

  // ✅ Spinner-safe navigation handler
  const handleNavClick = (href) => {
    if (pathname === href) {
      setLoading(false); // prevent endless spinner
      return;
    }
    setLoading(true);
    router.push(href);
  };

  if (status === "loading") {
    return (
      <header className="flex justify-between items-center px-6 py-4 shadow-md bg-white">
        <div className="text-2xl font-bold text-blue-700">FarmEasy</div>
        <div className="text-black">Loading...</div>
      </header>
    );
  }

  return (
    <>
      {/* Navbar */}
      {!session ? (
        <header className="flex justify-between items-center px-6 py-4 shadow-md bg-white print:hidden">
          <Link href="/dashboard" className="text-2xl font-bold text-blue-700">
            FarmEasy
          </Link>
          <div className="space-x-4">
            <Link href="/owner/login" className="text-blue-700 font-medium">
              Login
            </Link>
            <Link href="/owner/register" className="text-blue-700 font-medium">
              Register
            </Link>
          </div>
        </header>
      ) : (
        <header className="bg-white shadow-md px-6 py-4 print:hidden relative">
          <div className="flex justify-between items-center">
            {/* Brand */}
            <Link href="/dashboard" className="text-2xl font-bold text-blue-700">
              FarmEasy
            </Link>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center justify-between w-full ml-6">
              <div className="flex items-center gap-6">
                <NavLinks onNavClick={handleNavClick} />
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
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50 overflow-hidden">
                      <button
                        onClick={handleEditDetails}
                        className="w-full text-left px-4 py-2 text-black hover:bg-gray-100 transition duration-150"
                      >
                        Edit Account Details
                      </button>
                      <Link
                        href="/archive"
                        className="block px-4 py-2 text-black hover:bg-gray-100 transition duration-150"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Archive
                      </Link>
                      <button
                        onClick={handleChangePassword}
                        className="w-full text-left px-4 py-2 text-black hover:bg-gray-100 transition duration-150"
                      >
                        Change Password
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirm(true)}
                        className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-100 transition duration-150"
                      >
                        Delete Account
                      </button>
                    </div>
                  )}
                </div>

                {/* Logout */}
                <button
                  onClick={() => setShowConfirm(true)}
                  className="px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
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
              <span className="text-xl font-['Montserrat']">
                {session.user.name || session.user.email}
              </span>

              <div className="flex flex-col gap-2">
                <NavLinks onNavClick={handleNavClick} mobile closeMenu={() => setIsOpen(false)} />
              </div>

              {/* More Settings */}
              <div className="flex flex-col mt-2">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="flex justify-between items-center text-lg text-black hover:text-blue-700"
                >
                  More Settings
                  <span className="ml-2">{showSettings ? "▲" : "▼"}</span>
                </button>

                {showSettings && (
                  <div className="ml-4 mt-2 flex flex-col gap-2">
                    <button
                      onClick={handleEditDetails}
                      className="text-black hover:text-blue-700 text-left"
                    >
                      Edit Account Details
                    </button>
                    <Link
                      href="/archive"
                      className="text-black hover:text-blue-700"
                      onClick={() => setDropdownOpen(false)}
                    >
                      Archive
                    </Link>
                    <button
                      onClick={handleChangePassword}
                      className="text-black hover:text-blue-700 text-left"
                    >
                      Change Password
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="text-red-600 text-left"
                    >
                      Delete Account
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowConfirm(true)}
                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition mt-3"
              >
                Logout
              </button>
            </nav>
          )}
        </header>
      )}

      {/* ✅ Fullscreen Spinner Overlay */}
      {loading && (
        <div className="fixed inset-0 flex items-center justify-center bg-white/80 z-[9999]">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-[9999]">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm text-center">
            <p className="mb-4 text-black">Are you sure you want to log out?</p>
            <div className="flex justify-around">
              <button
                className="bg-green-600 text-white px-4 py-2 rounded"
                onClick={handleLogout}
              >
                Yes
              </button>
              <button
                className="bg-red-600 text-white px-4 py-2 rounded"
                onClick={() => setShowConfirm(false)}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-[9999]">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm text-center">
            <p className="mb-4 text-black">
              Are you sure you want to delete your account? <br />
              <span className="font-semibold">{session?.user?.email}</span>{" "}
              <br />
              <span className="text-red-600 font-semibold">
                This action is irreversible.
              </span>
            </p>
            <div className="flex justify-around">
              <button
                className="bg-red-600 text-white px-4 py-2 rounded"
                onClick={handleDeleteAccount}
              >
                Yes, Delete
              </button>
              <button
                className="bg-gray-500 text-white px-4 py-2 rounded"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

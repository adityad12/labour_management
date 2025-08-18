
'use client';

import React from 'react';
import Link from "next/link";
import { signOut } from "next-auth/react";

export default function NavLinks() {
  return (
    <>
      <Link href="/dashboard" className="hover:text-blue-600">Dashboard</Link>
      <Link href="/workers" className="hover:text-blue-600">Workers</Link>
      <Link href="/attendance" className="hover:text-blue-600">Attendance</Link>
      <Link href="/ledger" className="hover:text-blue-600">Ledger</Link>
      <Link href="/payouts" className="hover:text-blue-600">Payouts</Link>
      <Link href="/archive" className="hover:text-blue-600">Archive</Link>
      <button
        onClick={() => signOut({ callbackUrl: '/' })}
        className="text-red-500 hover:text-red-700 text-left"
      >
        Logout
      </button>
    </>
  );
}
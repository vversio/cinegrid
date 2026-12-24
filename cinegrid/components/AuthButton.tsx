'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { User } from '@supabase/supabase-js';

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || '';

interface AuthButtonProps {
  user: User | null;
  onAuthChange: () => void;
}

export default function AuthButton({ user, onAuthChange }: AuthButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Check if current user is admin
  const isAdmin = user?.email === ADMIN_EMAIL;
  
  // Hide completely for non-admin visitors (but allow admin to sign in)
  // Show button if: not authenticated (admin can sign in) OR authenticated admin
  if (user && !isAdmin) {
    return null; // Hide for authenticated non-admin users
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Only allow admin email to sign in
    if (email !== ADMIN_EMAIL) {
      setError('Access denied. Only admin can sign in.');
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setShowForm(false);
      setEmail('');
      setPassword('');
      onAuthChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    await supabase.auth.signOut();
    onAuthChange();
    setIsLoading(false);
  };

  if (user && isAdmin) {
    return (
      <button type="button" onClick={handleSignOut} disabled={isLoading} title={user.email} className="btn">
        {isLoading ? 'Signing out' : 'Sign out'}
      </button>
    );
  }

  return (
    <div className="relative">
      <button type="button" onClick={() => setShowForm(!showForm)} aria-expanded={showForm} className="btn">
        by vversio
      </button>

      {/* Drops out of the header on desktop, sits inline in the mobile sheet */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 flex flex-col gap-3 xl:rounded-[14px] xl:bg-[#11161c] xl:shadow-2xl xl:absolute xl:right-0 xl:top-full xl:w-72 xl:border xl:border-border-default xl:p-4"
        >
          <input
            type="email"
            aria-label="Admin email"
            placeholder="Admin email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="field field-lg"
          />
          <input
            type="password"
            aria-label="Password"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="field field-lg"
          />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" disabled={isLoading} className="btn btn-chrome !h-11">
            {isLoading ? 'Signing in' : 'Sign in'}
          </button>
        </form>
      )}
    </div>
  );
}

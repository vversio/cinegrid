'use client';

import { useState } from 'react';
import Dialog from '@/components/Dialog';

interface SignInDialogProps {
  onClose: () => void;
  signIn: (email: string, password: string) => Promise<void>;
}

export default function SignInDialog({ onClose, signIn }: SignInDialogProps) {
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setIsBusy(true);
    setError('');
    try {
      await signIn(String(form.get('email')), String(form.get('password')));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
      setIsBusy(false);
    }
  };

  return (
    <Dialog label="Sign in" onClose={onClose}>
      <form onSubmit={handleSubmit} className="form">
        <h2>Sign in</h2>
        <p>This log belongs to vversio. Signing in is only for adding and editing titles.</p>
        <label>
          Email
          <input className="field" type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input className="field" type="password" name="password" autoComplete="current-password" minLength={6} required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="btn btn-solid" disabled={isBusy}>
          {isBusy ? 'Signing in' : 'Sign in'}
        </button>
      </form>
    </Dialog>
  );
}

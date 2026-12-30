import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { loginWithPassword } from '../lib/store';

interface LoginScreenProps {
  onSuccess: () => void;
}

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await loginWithPassword(password);
    setLoading(false);
    if (result.ok) {
      onSuccess();
    } else {
      setError(result.error || 'Palavra-passe incorreta');
    }
  }

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-6 py-10 bg-zinc-950 safe-top safe-bottom">
      <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-7 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-amber-500 text-zinc-950 flex items-center justify-center font-black text-2xl mb-5 shadow-lg shadow-amber-500/20">
          LP
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white">Ls Précios</h1>
        <p className="text-sm text-zinc-400 mt-1 mb-6">
          Introduz a palavra-passe para aceder à caixa e às vendas.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Palavra-passe"
              autoFocus
              autoComplete="current-password"
              className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 focus:outline-none rounded-xl pl-10 pr-4 py-3.5 text-base text-white placeholder:text-zinc-500"
            />
          </div>

          {error && (
            <p className="text-sm text-rose-400 font-medium bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-400 active:scale-[0.98] disabled:opacity-50 text-zinc-950 font-extrabold text-base py-3.5 rounded-xl transition cursor-pointer"
          >
            {loading ? 'A entrar...' : 'Entrar'}
          </button>
        </form>

        <p className="text-xs text-zinc-500 text-center mt-5">
          Funciona 100% offline. Sincroniza automaticamente quando houver net.
        </p>
      </div>
    </div>
  );
}

import { useState } from 'react';

export function App() {
  const [count, setCount] = useState(0);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950 text-slate-100">
      <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl text-center space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">AI Hadi Assistant</h1>
        <p className="text-sm text-slate-400">
          Entry point <code>/src/main.tsx</code> is properly configured for Vite + Cloudflare Pages.
        </p>
        <button
          type="button"
          onClick={() => setCount((prev) => prev + 1)}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium transition"
        >
          Count is {count}
        </button>
      </div>
    </main>
  );
}

export default App;

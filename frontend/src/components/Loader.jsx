import { Loader2 } from 'lucide-react';

function Loader({ message = 'Loading…' }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-500" aria-hidden="true" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export default Loader;

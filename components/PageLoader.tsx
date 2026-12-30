export default function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="min-h-[50vh] bg-gray-50 dark:bg-slate-900 flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 rounded-full border-2 border-red-200 border-t-red-600 animate-spin" />
        <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

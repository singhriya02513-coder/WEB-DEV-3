export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-cine-muted">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-cine-elevated border-t-cine-red" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

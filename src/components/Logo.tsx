export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${className}`} aria-label="FITTiFY">
      <svg width="30" height="16" viewBox="0 0 30 16" fill="none" aria-hidden>
        <circle cx="7.5" cy="8" r="6" stroke="currentColor" strokeWidth="2" />
        <circle cx="22.5" cy="8" r="6" stroke="currentColor" strokeWidth="2" />
        <path d="M13.5 7.5c1-1 2-1 3 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="text-[1.15rem]">FITTi<span className="text-mint-700">FY</span></span>
    </span>
  );
}

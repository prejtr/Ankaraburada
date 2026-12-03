export function Brand() {
  return (
    <div className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.svg" alt="" width={32} height={32} />
      <p className="font-display text-xl font-bold">
        Ankara <span className="font-sans text-lg font-bold text-primary">burada</span>
      </p>
    </div>
  );
}

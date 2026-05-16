export function BootScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-950">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        className="h-24 w-auto animate-pulse mb-4 object-contain"
        alt="Alsari Capital"
      />
      <p className="text-zinc-500 text-sm font-medium tracking-wider">NEURAL FINANCE V3.0</p>
    </div>
  );
}

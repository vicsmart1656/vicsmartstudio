/** Light accents inside a dark navy hero; text sits on the solid navy, so contrast holds. */
export function HeroGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[linear-gradient(120deg,#0B1326_0%,#132a6b_55%,#1D4ED8_100%)]" />
      <div className="absolute -top-24 -right-16 size-80 rounded-full bg-[#60a5fa]/35 blur-3xl" />
      <div className="absolute -bottom-28 left-1/3 size-72 rounded-full bg-[#a78bfa]/25 blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:18px_18px]" />
    </div>
  );
}

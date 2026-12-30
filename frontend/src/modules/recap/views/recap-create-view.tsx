import { Sparkles } from 'lucide-react';
import { RecapWizard } from '../components/recap-wizard';

function PreviewMock() {
  return (
    <div className="relative mx-auto w-full max-w-[300px] animate-float">
      <div className="absolute -inset-6 rounded-[40px] bg-brand opacity-30 blur-3xl" />
      <div
        className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-white/15 p-6 shadow-2xl"
        style={{ background: 'linear-gradient(160deg,#020c20 0%,#020c20 40%,#002147 100%)' }}
        aria-hidden
      >
        <div className="absolute -right-16 -top-16 size-48 rounded-full bg-[#ffb606] opacity-30 blur-3xl" />
        <span className="relative rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold tracking-widest">আমার বছর ২০২৬</span>
        <p className="relative mt-6 font-bangla text-sm opacity-80">রাফি</p>
        <p className="relative font-bangla text-3xl font-extrabold leading-tight">নীরব পরিশ্রমী</p>
        <div className="relative mt-5 flex gap-2">
          <div className="rounded-2xl bg-white px-3 py-2 text-[#002147]">
            <p className="text-[8px] font-bold uppercase">Score</p>
            <p className="text-3xl font-extrabold leading-none">৮৭</p>
          </div>
          <div className="flex-1 rounded-2xl border border-white/15 bg-white/10 px-3 py-2">
            <p className="text-xl">🔥</p>
            <p className="font-bangla text-xs font-bold">ফুল গ্রাইন্ড</p>
          </div>
        </div>
        <div className="relative mt-2 grid grid-cols-2 gap-2">
          {['🎓 শিক্ষার্থী', 'কোডিং', '▮▮▮▮▯', '▮▮▮▯▯'].map((t) => (
            <div key={t} className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 font-bangla text-[10px] font-bold">
              {t}
            </div>
          ))}
        </div>
        <p className="absolute bottom-5 left-6 text-[9px] opacity-70">#MyYear2026</p>
      </div>
    </div>
  );
}

export function RecapCreateView() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-14 lg:py-14">
      <section className="lg:sticky lg:top-14">
        <span className="inline-flex items-center gap-2 rounded-full glass px-3 py-1.5 text-xs font-semibold text-white/80">
          <Sparkles className="size-3.5 text-amber-300" /> Year Recap 2026
        </span>
        <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Your whole year,
          <br />
          <span className="text-brand">in one card.</span>
        </h1>
        <p className="mt-4 font-bangla text-lg text-white/60">১ মিনিটে কয়েকটা প্রশ্নের উত্তর দাও, পেয়ে যাও তোমার বছরের শেয়ারযোগ্য কার্ড।</p>
        <p className="mt-5 text-sm text-white/50">⏱ 1 minute · 3 post styles · Share to Facebook</p>
        <div className="mt-10 hidden lg:block">
          <PreviewMock />
        </div>
      </section>
      <section>
        <RecapWizard />
      </section>
    </div>
  );
}

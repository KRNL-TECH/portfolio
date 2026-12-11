"use client";

import { useEffect, useState } from "react";
import fallback from "@/data/packages.json";
import { WA_LINK } from "@/lib/contact";
import Reveal from "./Reveal";
import SpotlightCard from "./SpotlightCard";

type Pkg = {
  id?: string;
  name: string;
  posts: number;
  reels: number;
  priceMonthly?: string;
  price3Months?: string;
  features: string[];
  popular?: boolean;
};
type Period = "monthly" | "quarterly";

export default function Packages() {
  const [packages, setPackages] = useState<Pkg[]>(fallback);
  const [period, setPeriod] = useState<Period>("monthly");

  useEffect(() => {
    fetch("/api/packages")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.packages)) setPackages(d.packages);
      })
      .catch(() => {});
  }, []);

  const months = period === "monthly" ? 1 : 3;
  const periodLabel = months === 1 ? "month" : "3 months";

  const tab = (value: Period, label: string) => (
    <button
      onClick={() => setPeriod(value)}
      className={
        "rounded-full px-5 py-2 text-sm font-semibold transition " +
        (period === value ? "bg-cyan text-navy" : "text-white/70 hover:text-white")
      }
    >
      {label}
    </button>
  );

  return (
    <section id="packages" className="bg-navy text-white">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <Reveal>
          <h2 className="text-3xl font-extrabold">Social Media Packages</h2>
          <span className="mt-3 mb-4 block h-1 w-12 rounded bg-cyan" />
          <p className="mb-8 max-w-2xl text-white/70">
            Choose a monthly or 3-month plan. We plan and publish your content, manage your pages, and reply to your messages and comments.
          </p>
          <div className="mb-10 inline-flex rounded-full bg-white/10 p-1">
            {tab("monthly", "Monthly")}
            {tab("quarterly", "3 Months")}
          </div>
        </Reveal>

        <div className="grid items-stretch gap-6 md:grid-cols-3">
          {packages.map((p, i) => {
            const price = months === 1 ? p.priceMonthly : p.price3Months;
            const text = encodeURIComponent(`Hi, I'm interested in the ${p.name} social media package (${months === 1 ? "monthly" : "3 months"}).`);
            return (
              <Reveal key={p.id || p.name} delay={i * 100} className="h-full">
                <SpotlightCard
                  className={
                    "flex h-full flex-col rounded-2xl border bg-white p-6 text-navy " +
                    (p.popular ? "border-cyan ring-4 ring-cyan/30" : "border-line")
                  }
                >
                  {p.popular && (
                    <span className="mb-3 inline-block self-start rounded-full bg-cyan px-3 py-0.5 text-xs font-bold text-navy">
                      Most popular
                    </span>
                  )}
                  <h3 className="text-xl font-bold">{p.name}</h3>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-xl bg-mist py-3">
                      <p className="text-3xl font-extrabold">{p.posts}</p>
                      <p className="text-xs text-muted">Posts / month</p>
                    </div>
                    <div className="rounded-xl bg-mist py-3">
                      <p className="text-3xl font-extrabold">{p.reels}</p>
                      <p className="text-xs text-muted">Reels / month</p>
                    </div>
                  </div>
                  {months > 1 && (
                    <p className="mt-2 text-center text-xs text-muted">
                      Total over 3 months: {p.posts * 3} posts · {p.reels * 3} reels
                    </p>
                  )}

                  <div key={period} className="word-in mt-5">
                    {price ? (
                      <p>
                        <span className="text-2xl font-extrabold">{price}</span>{" "}
                        <span className="text-sm text-muted">/ {periodLabel}</span>
                      </p>
                    ) : (
                      <p className="text-lg font-bold text-cyan-dark">Contact us for pricing</p>
                    )}
                  </div>

                  <ul className="mt-5 flex-1 space-y-2 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <span className="font-bold text-cyan-dark">✓</span>
                        <span className="text-muted">{f}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href={`${WA_LINK}?text=${text}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 block rounded-xl bg-navy py-3 text-center font-semibold text-white transition hover:-translate-y-0.5 hover:bg-navy/90"
                  >
                    Choose this package
                  </a>
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
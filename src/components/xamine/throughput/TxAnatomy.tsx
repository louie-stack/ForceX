"use client";

import { useEffect, useRef, useState } from "react";
import { reduceMotion } from "@/lib/gsap";

/**
 * The methodology, run on one illustrative transaction. Four steps cycle:
 * outputs are classified into tiers, payment outputs are summed against
 * gross, the confidence band is drawn, and the bucket is valued in USD.
 * Step copy follows ForceX's governed Adjusted Economic Volume method.
 * The step list on the left and the card on the right share one clock.
 */
const STEPS = [
  { title: "Classify every output", body: "Every transparent output of every transaction is classified into one of four tiers (payment, change-likely, change, or uncertain) using on-chain signals such as transaction shape, output value patterns, script-type composition, and round-number / dust heuristics." },
  { title: "Sum the payments", body: "The Payment series sums the value of outputs classified as payments; the Gross series sums all transparent output value for reference." },
  { title: "Draw the confidence band", body: "The band around the Payment line reflects the value range covered by the lower-confidence tiers: its floor is the high-confidence-payment-only total, and its ceiling adds in the uncertain tier." },
  { title: "Value in LTC or USD", body: "Toggle USD to value each bucket at the day's closing Kraken spot price." },
];

const GROSS = 57.9998;
const PAY = 12.4;
const UNCERTAIN = 8;

export function TxAnatomy({ height }: { height: number | null }) {
  const host = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    // Reduced motion: no clock; the steps stay clickable.
    if (reduceMotion() || manual) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.25 });
    if (host.current) io.observe(host.current);
    const id = window.setInterval(() => {
      if (visible && !document.hidden) setStep((s) => (s + 1) % 4);
    }, 2800);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, [manual]);

  const s = step;
  const adjusted = s >= 1;
  const banded = s >= 2;

  return (
    <div className="et-anat" ref={host}>
      <ol className="et-steps">
        {STEPS.map((it, i) => (
          <li key={it.title}>
            <button
              type="button"
              className={`et-step ${i === s ? "is-active" : ""} ${i < s ? "is-done" : ""}`}
              aria-pressed={i === s}
              onClick={() => {
                setManual(true);
                setStep(i);
              }}
            >
              <span className="et-step__n mono">{String(i + 1).padStart(2, "0")}</span>
              <span className="et-step__copy">
                <b>{it.title}</b>
                <span>{it.body}</span>
              </span>
              <i className="et-step__bar" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>

      <div className={`xi xi--card et-tx is-s${s}`} aria-live="polite">
        <i className="xi__corner xi__corner--tl" aria-hidden="true" />
        <i className="xi__corner xi__corner--tr" aria-hidden="true" />
        <i className="xi__corner xi__corner--bl" aria-hidden="true" />
        <i className="xi__corner xi__corner--br" aria-hidden="true" />
        <header className="et-tx__head mono">
          <span>
            <i className="xi__dot" aria-hidden="true" /> Transaction · illustrative
          </span>
          <span className="et-tx__step">
            Step {String(s + 1).padStart(2, "0")} / 04
          </span>
        </header>

        <div className="et-tx__body">
          <div className="et-tx__col">
            <span className="et-tx__label mono">Inputs</span>
            <div className="et-row et-row--in">
              <span className="mono">ltc1q8m…u4fa</span>
              <b className="mono">30.0000</b>
            </div>
            <div className="et-row et-row--in">
              <span className="mono">ltc1q8m…9d2c</span>
              <b className="mono">28.0000</b>
            </div>
          </div>

          <div className="et-tx__flow" aria-hidden="true">
            <svg viewBox="0 0 40 120" preserveAspectRatio="none">
              <path d="M0 30 C 20 30, 20 60, 40 60 M0 90 C 20 90, 20 60, 40 60" />
            </svg>
          </div>

          <div className="et-tx__col">
            <span className="et-tx__label mono">Outputs</span>
            <div className="et-row et-row--pay">
              <span className="mono">ltc1qxy…k29w</span>
              <b className="mono">12.4000</b>
              <em className="et-tag et-tag--pay mono">Payment</em>
            </div>
            <div className="et-row et-row--change">
              <span className="mono">ltc1q8m…u4fa</span>
              <b className="mono">37.5998</b>
              <em className="et-tag et-tag--cut mono">Change</em>
            </div>
            <div className="et-row et-row--self">
              <span className="mono">ltc1q8m…71ee</span>
              <b className="mono">8.0000</b>
              <em className="et-tag et-tag--unc mono">Uncertain</em>
            </div>
          </div>
        </div>

        <footer className="et-tx__tally">
          <div className="et-bar">
            <span className="et-bar__label mono">Gross output</span>
            <span className="et-bar__track">
              <i style={{ width: "100%" }} />
            </span>
            <b className="mono">{GROSS.toFixed(4)} LTC</b>
          </div>
          <div className={`et-bar et-bar--pay ${adjusted ? "is-on" : ""}`}>
            <span className="et-bar__label mono">Adjusted payment</span>
            <span className="et-bar__track">
              <i style={{ width: adjusted ? `${(PAY / GROSS) * 100}%` : "100%" }} />
            </span>
            <b className="mono">{adjusted ? `${PAY.toFixed(4)} LTC` : "…"}</b>
          </div>
          <div className={`et-bar et-bar--band ${banded ? "is-on" : ""}`}>
            <span className="et-bar__label mono">Confidence band</span>
            <span className="et-bar__track">
              <i className="et-bar__ceil" style={{ width: banded ? `${((PAY + UNCERTAIN) / GROSS) * 100}%` : "0%" }} />
              <i style={{ width: banded ? `${(PAY / GROSS) * 100}%` : "0%" }} />
            </span>
            <b className="mono">{banded ? `${PAY.toFixed(2)}–${(PAY + UNCERTAIN).toFixed(2)} LTC` : "…"}</b>
          </div>
          <div className={`et-anchor mono ${s === 3 ? "is-on" : ""}`}>
            <i aria-hidden="true" />
            USD at the day&apos;s closing Kraken spot price
          </div>
        </footer>
      </div>
    </div>
  );
}

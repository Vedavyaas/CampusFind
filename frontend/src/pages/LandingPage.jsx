import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileSearch,
  PackagePlus,
  ShieldCheck,
  ArrowRight,
  ClipboardList,
  CheckCircle2,
  ChevronDown,
  Building2,
  MailCheck,
  Clock,
} from 'lucide-react';
import { useReveal } from '../hooks/useReveal';
import { SpotlightLink } from '../components/SpotlightCard';

const STAGES = [
  {
    id: 'report',
    label: '1. Report',
    tag: 'SUBMISSION',
    title: 'Submit item details',
    desc: 'Verify your email with an OTP, share details, and get a reference code.',
    pill: 'OTP Verified',
    tone: 'submitted',
    icon: ClipboardList,
    code: 'CF-L-26····',
  },
  {
    id: 'handover',
    label: '2. Handover',
    tag: 'SAFEKEEPING',
    title: 'Bring found items in',
    desc: "Found items must be submitted to the Students' Union Administration Room within 2 hours.",
    pill: 'Within 2 Hours',
    tone: 'review',
    icon: Building2,
    code: 'UNION ROOM',
  },
  {
    id: 'return',
    label: '3. Return',
    tag: 'RESOLUTION',
    title: 'Verified handover',
    desc: 'Recovered items are returned to their rightful owners upon proof of ownership.',
    pill: 'ID Verified',
    tone: 'handover',
    icon: CheckCircle2,
    code: 'RETURNED',
  },
];

export function LandingPage() {
  const [activeStage, setActiveStage] = useState(0);
  const [stagePaused, setStagePaused] = useState(false);
  const [actionsRef, actionsVisible] = useReveal();
  const [stepsRef, stepsVisible] = useReveal();
  const [charterRef, charterVisible] = useReveal();

  useEffect(() => {
    document.title = 'CampusFind — Campus Lost & Found Portal';
  }, []);

  useEffect(() => {
    if (stagePaused) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % STAGES.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [stagePaused]);

  const stage = STAGES[activeStage];
  const StageIcon = stage.icon;

  return (
    <div className="landing-wrapper animate-fade-in">
      {/* DUAL ACTIONS */}
      <section
        ref={actionsRef}
        className={`reveal ${actionsVisible ? 'is-visible' : ''}`}
        aria-labelledby="actions-heading"
      >
        <div className="section-head section-head-centered">
          <span className="kicker">START NOW</span>
          <h2 id="actions-heading" className="section-title">What brings you here?</h2>
        </div>

        <div className="dual-action-grid">
          <SpotlightLink
            to="/report-lost"
            className="case-action-card case-action-lost interactive-card"
          >
            <div>
              <div className="case-action-top">
                <span className="kicker">DOSSIER 01</span>
                <div className="case-action-icon icon-brass icon-pop" aria-hidden="true">
                  <FileSearch size={23} />
                </div>
              </div>
              <h3 className="case-action-title">I Lost Something</h3>
              <p className="case-action-desc">
                Share item details &amp; location in under 2 minutes.
              </p>
            </div>
            <span className="btn btn-brass btn-full">
              <span>File Lost Report</span>
              <ArrowRight size={17} className="arrow-glide" aria-hidden="true" />
            </span>
          </SpotlightLink>

          <SpotlightLink
            to="/report-found"
            className="case-action-card case-action-found interactive-card"
          >
            <div>
              <div className="case-action-top">
                <span className="kicker kicker-forest">DOSSIER 02</span>
                <div className="case-action-icon icon-forest icon-pop" aria-hidden="true">
                  <PackagePlus size={23} />
                </div>
              </div>
              <h3 className="case-action-title">I Found Something</h3>
              <p className="case-action-desc">
                Log the item and submit it to the Students&rsquo; Union Administration Room within 2 hours.
              </p>
            </div>
            <span className="btn btn-primary btn-full">
              <span>Register Found Item</span>
              <ArrowRight size={17} className="arrow-glide" aria-hidden="true" />
            </span>
          </SpotlightLink>
        </div>
      </section>

      {/* 3 COMPACT STEPS */}
      <section
        ref={stepsRef}
        className={`reveal ${stepsVisible ? 'is-visible' : ''}`}
        aria-labelledby="how-heading"
      >
        <div className="section-head section-head-centered">
          <span className="kicker kicker-forest">PROCESS</span>
          <h2 id="how-heading" className="section-title">Simple. Fair. Transparent.</h2>
        </div>

        <div className="steps-grid">
          <article className="step-card interactive-card">
            <div className="step-card-header">
              <span className="step-num-mono">01</span>
              <div className="case-action-icon icon-brass icon-pop" style={{ width: 38, height: 38, borderRadius: 10 }} aria-hidden="true">
                <ClipboardList size={18} />
              </div>
            </div>
            <h3 className="step-card-title">Submit a report</h3>
            <p className="step-card-text">Verify your email with a one-time code.</p>
          </article>

          <article className="step-card interactive-card">
            <div className="step-card-header">
              <span className="step-num-mono">02</span>
              <div className="case-action-icon icon-forest icon-pop" style={{ width: 38, height: 38, borderRadius: 10 }} aria-hidden="true">
                <Building2 size={18} />
              </div>
            </div>
            <h3 className="step-card-title">Physical handover</h3>
            <p className="step-card-text">Submit found items to the Students&rsquo; Union Room within 2 hours.</p>
          </article>

          <article className="step-card interactive-card">
            <div className="step-card-header">
              <span className="step-num-mono">03</span>
              <div className="case-action-icon icon-olive icon-pop" style={{ width: 38, height: 38, borderRadius: 10 }} aria-hidden="true">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <h3 className="step-card-title">Proof &amp; return</h3>
            <p className="step-card-text">Items are returned to their rightful owners after verification.</p>
          </article>
        </div>
      </section>

      {/* GUIDELINES CALLOUT */}
    </div>
  );
}

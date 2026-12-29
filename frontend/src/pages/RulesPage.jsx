import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ScrollText,
  FileSearch,
  PackagePlus,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ArrowLeft,
  Building2,
} from 'lucide-react';

const LOST_RULES = [
  {
    title: 'Accurate Reporting',
    body: 'Provide complete and accurate details of the lost item, including its description, approximate location, date, and time of loss.',
  },
  {
    title: 'Prohibited Submissions',
    body: 'False, duplicate, misleading, or intentionally incomplete reports are strictly prohibited.',
  },
  {
    title: 'Privacy & Confidentiality',
    body: 'Do not include sensitive personal information or confidential credentials in item descriptions.',
  },
  {
    title: 'Recovery Efforts',
    body: 'The administration will make reasonable efforts to locate and return reported items; however, recovery cannot be guaranteed.',
  },
  {
    title: 'Proof of Ownership',
    body: 'Valid proof of ownership is required before any recovered item is released.',
  },
];

const FOUND_RULES = [
  {
    title: 'Genuine Descriptions',
    body: 'Provide an accurate description of the found item, including the approximate date, time, and location where it was discovered.',
  },
  {
    title: 'No False Reports',
    body: 'Submitting false, fabricated, or misleading found-item reports is strictly prohibited.',
  },
  {
    title: 'Mandatory 2-Hour Handover',
    body: "All found items logged on the portal must be physically submitted to the Students' Union Administration Room within 2 hours for verification and safekeeping.",
  },
  {
    title: 'Verification & Return',
    body: 'The administration will verify ownership claims and coordinate the return of found items to their rightful owners.',
  },
  {
    title: 'Disciplinary Action',
    body: 'Portal misuse, fraudulent claims, impersonation, or deliberate submission of false information constitutes serious misconduct and may result in disciplinary action under institutional regulations.',
  },
];

export function RulesPage() {
  useEffect(() => {
    document.title = 'Rules & Guidelines — CampusFind';
  }, []);

  return (
    <div className="rules-page-container animate-fade-in">
      <div className="form-nav-row">
        <Link to="/" className="back-link-btn">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back</span>
        </Link>
        <span className="status-badge status-review">
          <ShieldCheck size={12} aria-hidden="true" />
          <span>Official Regulations</span>
        </span>
      </div>

      {/* Header */}
      <header className="rules-hero-card">
        <div className="rules-hero-top">
          <span className="kicker">
            <ScrollText size={13} aria-hidden="true" />
            <span>CAMPUS LOST &amp; FOUND REGULATIONS</span>
          </span>
        </div>
        <h1 className="rules-title">Rules &amp; Guidelines</h1>
        <p className="rules-intro">
          Please read the following rules and guidelines carefully before using the Campus Lost &amp; Found Portal. All users are expected to comply with these regulations to ensure a fair, transparent, and responsible lost-and-found process.
        </p>
      </header>

      {/* Two Dossier Rule Cards */}
      <div className="rules-sections-grid">
        {/* Section 1: Requesting a Lost Item */}
        <section className="rules-dossier-card rules-dossier-lost" aria-labelledby="rules-lost-heading">
          <div className="rules-dossier-header">
            <div className="case-action-icon icon-brass" aria-hidden="true">
              <FileSearch size={22} />
            </div>
            <div>
              <span className="kicker">SECTION 01</span>
              <h2 id="rules-lost-heading" className="rules-section-title">
                Lost Item Reports
              </h2>
            </div>
          </div>

          <ol className="rules-numbered-list">
            {LOST_RULES.map((rule, index) => (
              <li key={rule.title} className="rules-list-item">
                <span className="rules-num rules-num-brass" aria-hidden="true">{index + 1}</span>
                <span>
                  <strong>{rule.title}:</strong> {rule.body}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 2: Reporting a Found Item */}
        <section className="rules-dossier-card rules-dossier-found" aria-labelledby="rules-found-heading">
          <div className="rules-dossier-header">
            <div className="case-action-icon icon-forest" aria-hidden="true">
              <PackagePlus size={22} />
            </div>
            <div>
              <span className="kicker kicker-forest">SECTION 02</span>
              <h2 id="rules-found-heading" className="rules-section-title">
                Found Item Reports
              </h2>
            </div>
          </div>

          <ol className="rules-numbered-list">
            {FOUND_RULES.map((rule, index) => {
              const isHandover = index === 2;
              const isMisconduct = index === 4;
              return (
                <li
                  key={rule.title}
                  className={`rules-list-item ${isHandover ? 'rules-item-callout' : ''} ${isMisconduct ? 'rules-item-warning' : ''}`}
                >
                  <span
                    className={`rules-num ${isMisconduct ? 'rules-num-danger' : 'rules-num-forest'}`}
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span>
                    {isHandover && (
                      <strong className="rules-inline-tag rules-tag-forest">
                        <Building2 size={12} aria-hidden="true" />
                        <span>2-Hour Requirement</span>
                      </strong>
                    )}
                    {isMisconduct && (
                      <strong className="rules-inline-tag rules-tag-danger">
                        <AlertTriangle size={12} aria-hidden="true" />
                        <span>Serious Misconduct</span>
                      </strong>
                    )}
                    <strong>{rule.title}:</strong> {rule.body}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

    </div>
  );
}


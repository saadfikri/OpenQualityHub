import { useState } from 'react';
import {
  BookOpen, TestTube2, AlertTriangle, Rocket, Bell, BarChart3, Bug,
  FileText, ChevronRight, Zap, CheckCircle2, Clock, Mail, MessageSquare,
  Download, Settings, Users, Plug, Shield, TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Navigation ───────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: 'overview',        label: 'What is Open Quality Hub?', icon: BookOpen   },
  { id: 'getting-started', label: 'Getting Started',           icon: Zap        },
  { id: 'test-runs',       label: 'Importing Test Results',    icon: TestTube2  },
  { id: 'dashboard',       label: 'Reading Your Dashboard',    icon: BarChart3  },
  { id: 'defects',         label: 'Managing Defects',          icon: Bug        },
  { id: 'flaky-tests',     label: 'Flaky Tests',               icon: AlertTriangle },
  { id: 'release-gates',   label: 'Release Quality Gates',     icon: Rocket     },
  { id: 'notifications',   label: 'Notifications & Alerts',    icon: Bell       },
  { id: 'reports',         label: 'Scheduled Reports',         icon: FileText   },
  { id: 'teams-users',     label: 'Teams & Users',             icon: Users      },
  { id: 'integrations',    label: 'Connecting Your Tools',     icon: Plug       },
  { id: 'faq',             label: 'FAQ',                       icon: Shield     },
] as const;

type SectionId = typeof SECTIONS[number]['id'];

// ─── Shared layout ────────────────────────────────────────────────────────────

function H1({ children }: { children: React.ReactNode }) {
  return <h1 className="text-[22px] font-bold text-[var(--oqh-text)] mb-2 leading-snug">{children}</h1>;
}
function Lead({ children }: { children: React.ReactNode }) {
  return <p className="text-[14.5px] text-[var(--oqh-text-muted)] mb-7 leading-relaxed">{children}</p>;
}
function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return <h2 id={id} className="text-[16px] font-semibold text-[var(--oqh-text)] mt-9 mb-3 pb-2 border-b border-[var(--oqh-border)]">{children}</h2>;
}
function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[13.5px] font-semibold text-[var(--oqh-text)] mt-5 mb-1.5">{children}</h3>;
}
function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[13.5px] text-[#374151] leading-relaxed mb-3">{children}</p>;
}
function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 border border-[#bfdbfe] bg-[#eff6ff] rounded-xl p-4 mb-5 text-[13px] text-[#1e3a5f] leading-relaxed">
      <span className="text-[#2563eb] text-lg leading-none mt-0.5">💡</span>
      <div>{children}</div>
    </div>
  );
}
function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 border border-[#fde68a] bg-[#fffbeb] rounded-xl p-4 mb-5 text-[13px] text-[#78350f] leading-relaxed">
      <span className="text-lg leading-none mt-0.5">⚠️</span>
      <div>{children}</div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 mb-5">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[var(--oqh-blue)] text-white text-[12px] font-bold flex items-center justify-center mt-0.5">
        {n}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13.5px] font-semibold text-[var(--oqh-text)] mb-1">{title}</p>
        <div className="text-[13px] text-[#374151] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

function NavPath({ items }: { items: string[] }) {
  return (
    <span className="inline-flex items-center gap-1 bg-[#f3f4f6] border border-[var(--oqh-border)] text-[12px] font-medium text-[#374151] px-2.5 py-1 rounded-lg">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="w-3 h-3 text-[#9ca3af]" />}
          {item}
        </span>
      ))}
    </span>
  );
}

function Tag({ children, color = 'gray' }: { children: React.ReactNode; color?: 'gray' | 'green' | 'blue' | 'red' | 'yellow' }) {
  const styles = {
    gray:   'bg-[#f3f4f6] text-[#374151] border-[#e5e7eb]',
    green:  'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]',
    blue:   'bg-[#dbeafe] text-[#1e40af] border-[#bfdbfe]',
    red:    'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]',
    yellow: 'bg-[#fef9c3] text-[#854d0e] border-[#fde047]',
  };
  return (
    <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-full border', styles[color])}>
      {children}
    </span>
  );
}

// ─── Visual UI mockups ────────────────────────────────────────────────────────

function ScreenMock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-[var(--oqh-border)] rounded-2xl overflow-hidden mb-6 shadow-sm">
      <div className="bg-[#f1f5f9] border-b border-[var(--oqh-border)] px-4 py-2 flex items-center gap-2">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
        </div>
        <span className="text-[11px] text-[#9ca3af] ml-2">{title}</span>
      </div>
      <div className="bg-white p-5">{children}</div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, change, good }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; value: string; change?: string; good?: boolean;
}) {
  return (
    <div className="border border-[var(--oqh-border)] rounded-xl p-3.5 flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="w-4 h-4 text-[#9ca3af]" />
        <span className="text-[11px] text-[var(--oqh-text-muted)] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-[22px] font-bold text-[var(--oqh-text)]">{value}</p>
      {change && (
        <p className={cn('text-[11px] mt-0.5 font-medium', good ? 'text-[#10b981]' : 'text-[#ef4444]')}>
          {change}
        </p>
      )}
    </div>
  );
}

function SimpleTable({ headers, rows }: {
  headers: string[];
  rows: (string | React.ReactNode)[][];
}) {
  return (
    <div className="border border-[var(--oqh-border)] rounded-xl overflow-hidden text-[12.5px] mb-5">
      <table className="w-full">
        <thead className="bg-[#f8fafc]">
          <tr>
            {headers.map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold text-[var(--oqh-text-muted)] uppercase tracking-wide border-b border-[var(--oqh-border)]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-[var(--oqh-border)] last:border-0 hover:bg-[#f9fafb] transition-colors">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-2.5 text-[var(--oqh-text)]">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Sections ─────────────────────────────────────────────────────────────────

function OverviewSection() {
  return (
    <div>
      <H1>What is Open Quality Hub?</H1>
      <Lead>
        Open Quality Hub is a central platform where your QA team can see the health of every
        project at a glance — test results, defects, flaky tests, and release readiness — all
        in one place, updated automatically every time your CI/CD pipeline runs.
      </Lead>

      <div className="grid grid-cols-2 gap-3 mb-7">
        {[
          { icon: TestTube2,    color: '#3b82f6', title: 'Automatic test tracking',  desc: 'Results from GitHub Actions, Jenkins, or any CI tool appear in the platform immediately after each build, with no manual uploads needed.' },
          { icon: Bell,         color: '#10b981', title: 'Smart notifications',      desc: 'Get an email or Slack message the moment your pass rate drops below your target, flaky tests spike, or a release gate fails.' },
          { icon: Rocket,       color: '#8b5cf6', title: 'Release confidence',       desc: 'Before shipping, check a single readiness score that combines test quality, open defects, and coverage — no spreadsheets required.' },
          { icon: FileText,     color: '#f59e0b', title: 'Automated reports',        desc: 'Weekly or monthly PDF quality summaries land in your inbox automatically, ready to share with management or clients.' },
          { icon: AlertTriangle,color: '#ef4444', title: 'Flaky test detection',     desc: 'Tests that sometimes pass and sometimes fail are flagged automatically so your team can prioritise fixing them.' },
          { icon: TrendingUp,   color: '#0ea5e9', title: 'Quality trends',           desc: 'Track pass rates, defect counts, and test volume over time so you can spot problems before they become blockers.' },
        ].map(({ icon: Icon, color, title, desc }) => (
          <div key={title} className="flex gap-3 border border-[var(--oqh-border)] rounded-2xl p-4">
            <div className="flex-shrink-0 mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: color + '18' }}>
              <Icon className="w-5 h-5" style={{ color }} />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-[var(--oqh-text)] mb-0.5">{title}</p>
              <p className="text-[12px] text-[var(--oqh-text-muted)] leading-relaxed">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <H2>Who is it for?</H2>
      <SimpleTable
        headers={['Role', 'What you get']}
        rows={[
          [<strong>QA Lead / Manager</strong>,        'Real-time quality score across all projects, release gate status, team performance overview.'],
          [<strong>QA Engineer</strong>,               'Per-run pass/fail breakdown, flaky test list, AI-powered failure analysis to pinpoint root cause.'],
          [<strong>Engineering Manager</strong>,       'Release readiness score with one-click sign-off, automated weekly summary reports.'],
          [<strong>Developer</strong>,                 'Immediate visibility into failures linked to their commits, defect status updates.'],
        ]}
      />

      <H2>Supported test frameworks</H2>
      <div className="flex flex-wrap gap-2 mb-2">
        {['JUnit 5', 'TestNG', 'Playwright', 'Cypress', 'WebdriverIO', 'Maestro (mobile)', 'Robot Framework'].map(f => (
          <span key={f} className="border border-[var(--oqh-border)] bg-[#f8fafc] text-[12px] font-medium text-[var(--oqh-text)] px-3 py-1 rounded-full">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

function GettingStartedSection() {
  return (
    <div>
      <H1>Getting Started</H1>
      <Lead>
        From first login to your first test result in under 10 minutes.
      </Lead>

      <H2>Step 1 — Log in</H2>
      <P>Open your browser and go to your Open Quality Hub URL. Enter your credentials and click <strong>Sign In</strong>.</P>

      <Tip>
        If your company deployed the demo environment, use the demo account:<br />
        <strong>Email:</strong> sarah.chen@demo.oqh &nbsp;·&nbsp; <strong>Password:</strong> Demo123!
      </Tip>

      <H2>Step 2 — Create a Team and a Project</H2>
      <Step n={1} title="Go to Teams">
        Click <NavPath items={['Teams']} /> in the left menu, then click <strong>+ New Team</strong>. Give it the name of your engineering team (e.g. "Platform Engineering").
      </Step>
      <Step n={2} title="Create your first Project">
        Click <NavPath items={['Projects']} /> → <strong>+ New Project</strong>. Select your team, give the project a name that matches your repository or application (e.g. "Payment Service"), and save.
      </Step>

      <ScreenMock title="Projects — Open Quality Hub">
        <div className="flex justify-between items-center mb-4">
          <p className="text-[14px] font-semibold text-[var(--oqh-text)]">Projects</p>
          <span className="bg-[var(--oqh-blue)] text-white text-[12px] font-semibold px-3 py-1.5 rounded-lg">+ New Project</span>
        </div>
        <div className="space-y-2">
          {[
            { name: 'Auth Service',    team: 'Platform Engineering', runs: 142, rate: '97.5%' },
            { name: 'Payment Gateway', team: 'Platform Engineering', runs: 89,  rate: '90.3%' },
            { name: 'Customer Portal', team: 'Web Applications',     runs: 310, rate: '99.1%' },
          ].map(p => (
            <div key={p.name} className="flex items-center justify-between border border-[var(--oqh-border)] rounded-xl px-4 py-3">
              <div>
                <p className="text-[13px] font-semibold text-[var(--oqh-text)]">{p.name}</p>
                <p className="text-[11px] text-[var(--oqh-text-muted)]">{p.team}</p>
              </div>
              <div className="text-right">
                <p className="text-[13px] font-bold text-[#10b981]">{p.rate}</p>
                <p className="text-[11px] text-[var(--oqh-text-muted)]">{p.runs} runs</p>
              </div>
            </div>
          ))}
        </div>
      </ScreenMock>

      <H2>Step 3 — Connect your CI/CD pipeline</H2>
      <P>
        Each time a build runs, your pipeline sends the test results to Open Quality Hub automatically.
        Go to <NavPath items={['Integrations']} /> and copy the webhook URL for your CI tool.
        Paste it into your pipeline — and that's it. No code changes required.
      </P>
      <P>
        See the <strong>Connecting Your Tools</strong> section for step-by-step instructions per CI system.
      </P>

      <H2>Step 4 — Set up your first alert</H2>
      <P>
        Go to <NavPath items={['Notification Channels']} /> and add your email address. Then go to
        <NavPath items={['Alert Rules']} /> and create a rule such as <em>"Notify me when the pass
        rate drops below 90%"</em>. You will receive an email automatically the moment this happens.
      </P>

      <H2>Step 5 — Explore your Dashboard</H2>
      <P>
        Go back to <NavPath items={['Dashboard']} />. Once your first test run comes in, you will see
        live pass rate trends, defect counts, and flaky test totals — all updated automatically.
      </P>
    </div>
  );
}

function TestRunsSection() {
  return (
    <div>
      <H1>Importing Test Results</H1>
      <Lead>
        Open Quality Hub receives test results automatically from your CI/CD pipeline. You can
        also upload results manually from the UI.
      </Lead>

      <H2>What happens when results come in?</H2>
      <P>
        Each time results arrive, the platform creates a <strong>Test Run</strong> record linked to
        your project and environment. It computes the pass rate, identifies new failures, detects
        flaky tests, and optionally triggers an AI analysis of failed tests — all automatically.
      </P>

      <H2>Automatic import via webhook (recommended)</H2>
      <P>No manual steps needed after the initial setup. Your pipeline sends results every time it runs.</P>
      <Step n={1} title="Go to Integrations">
        Click <NavPath items={['Integrations']} /> in the left menu.
      </Step>
      <Step n={2} title="Click your CI tool">
        Select the card for GitHub Actions, Jenkins, GitLab CI, or whichever tool you use.
      </Step>
      <Step n={3} title="Copy the webhook URL and secret">
        Each integration shows a unique URL and signing secret. Copy both.
      </Step>
      <Step n={4} title="Add to your pipeline">
        Paste the URL and secret into your CI configuration. For GitHub Actions, this means adding a
        step that posts test results after your test job. The integration page shows you the exact
        snippet to copy-paste.
      </Step>

      <Tip>
        Results typically appear in Open Quality Hub within seconds of your CI job finishing.
        Go to <NavPath items={['Test Runs']} /> to see them.
      </Tip>

      <H2>Manual upload from the UI</H2>
      <Step n={1} title='Open "Test Runs"'>
        Click <NavPath items={['Test Runs']} /> → <strong>+ Import Results</strong>.
      </Step>
      <Step n={2} title="Select your file">
        Choose the XML or JSON output file from your test framework (JUnit XML, Playwright JSON, Cypress JSON, etc.).
      </Step>
      <Step n={3} title="Pick the project and environment">
        Select the project and environment (Development, Staging, Production, etc.) that match this run.
      </Step>
      <Step n={4} title="Click Import">
        The results are processed immediately and the run appears in the list.
      </Step>

      <H2>Understanding a Test Run</H2>
      <ScreenMock title="Test Run detail — Open Quality Hub">
        <div className="flex gap-3 mb-4">
          <MetricCard icon={CheckCircle2} label="Passed"   value="312" change="↑ 4 vs last run" good={true} />
          <MetricCard icon={Bug}          label="Failed"   value="8"   change="↓ 2 vs last run" good={true} />
          <MetricCard icon={Clock}        label="Duration" value="4m 32s" />
          <MetricCard icon={TrendingUp}   label="Pass Rate" value="97.5%" change="↑ 0.6%" good={true} />
        </div>
        <div className="border border-[var(--oqh-border)] rounded-xl overflow-hidden text-[12px]">
          {[
            { name: 'LoginControllerTest.testValidLogin',    status: 'PASS', duration: '0.12s' },
            { name: 'PaymentServiceTest.testTimeoutHandling',status: 'FAIL', duration: '10.03s' },
            { name: 'CartServiceTest.testAddItem',           status: 'PASS', duration: '0.08s' },
          ].map((row, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2.5 border-b border-[var(--oqh-border)] last:border-0">
              <span className="text-[var(--oqh-text)] font-mono">{row.name}</span>
              <div className="flex items-center gap-3">
                <span className="text-[var(--oqh-text-muted)]">{row.duration}</span>
                <Tag color={row.status === 'PASS' ? 'green' : 'red'}>{row.status}</Tag>
              </div>
            </div>
          ))}
        </div>
      </ScreenMock>

      <H2>Supported file formats</H2>
      <SimpleTable
        headers={['Framework', 'File format']}
        rows={[
          ['JUnit / TestNG / Maven',    'XML (surefire-reports/)'],
          ['Playwright',                'JSON (playwright-report/)'],
          ['Cypress',                   'JSON (results.json)'],
          ['WebdriverIO',               'JSON'],
          ['Maestro (mobile)',          'JSON (flow results)'],
        ]}
      />
    </div>
  );
}

function DashboardSection() {
  return (
    <div>
      <H1>Reading Your Dashboard</H1>
      <Lead>
        The Dashboard gives you a real-time view of quality across all your projects.
        Every number updates automatically as new test results come in.
      </Lead>

      <ScreenMock title="Dashboard — Open Quality Hub">
        <div className="flex gap-3 mb-5">
          <MetricCard icon={TrendingUp}   label="Overall Pass Rate" value="94.2%" change="↑ 2.1% vs last week" good={true} />
          <MetricCard icon={Bug}          label="Open Defects"      value="23"    change="↑ 3 this week"       good={false} />
          <MetricCard icon={AlertTriangle}label="Flaky Tests"       value="12"    change="↑ 3 this week"       good={false} />
          <MetricCard icon={TestTube2}    label="Test Runs (30d)"   value="1,284" />
        </div>
        <div className="border border-[var(--oqh-border)] rounded-xl p-3">
          <p className="text-[11px] font-semibold text-[var(--oqh-text-muted)] uppercase tracking-wide mb-3">Pass Rate — Last 30 days</p>
          <div className="h-14 flex items-end gap-1">
            {[86,88,90,87,91,93,92,94,96,93,95,94,97,95,98,96,97,99,97,98,96,97,98,99,97,98,96,95,97,98].map((v, i) => (
              <div key={i} className="flex-1 rounded-t" style={{ height: `${(v - 84) * 7}%`, background: i > 24 ? '#3b82f6' : '#93c5fd' }} />
            ))}
          </div>
        </div>
      </ScreenMock>

      <H2>What each section means</H2>

      <H3>Pass Rate</H3>
      <P>The percentage of test cases that passed across all projects in the selected time window. A drop here is your first sign that something went wrong in a recent deployment.</P>

      <H3>Open Defects</H3>
      <P>Total number of defects with status <Tag color="red">OPEN</Tag> or <Tag color="yellow">IN PROGRESS</Tag> across all projects. Click the number to open the defect list filtered to open items.</P>

      <H3>Flaky Tests</H3>
      <P>Tests that sometimes pass and sometimes fail without code changes. These slow down your team because they create false alarms. The number here tells you how many need attention.</P>

      <H3>Pass Rate trend chart</H3>
      <P>Shows daily pass rates over your selected period (7 days, 30 days, 90 days). Dips often correspond to specific deployments — hover on a bar to see the date and value.</P>

      <H2>Changing the time period</H2>
      <P>Use the <Tag>7d</Tag> <Tag>30d</Tag> <Tag>90d</Tag> buttons at the top right of the chart to change the period. The metrics above the chart update to match your selected window.</P>

      <H2>Adding custom widgets</H2>
      <P>Click the <strong>+ Add Widget</strong> button on the dashboard to add a chart for a specific project, metric, or trend. Widgets can be rearranged by dragging them. Your layout is saved automatically.</P>

      <Tip>
        Pin the charts most relevant to your stakeholders — for example, a "Defect trend by severity" widget for management reviews, or a "Flaky tests by project" widget for your weekly QA meeting.
      </Tip>
    </div>
  );
}

function DefectsSection() {
  return (
    <div>
      <H1>Managing Defects</H1>
      <Lead>
        Track every defect found during testing. Link defects to the project and release they
        belong to so they appear in your release readiness check automatically.
      </Lead>

      <H2>Creating a defect</H2>
      <Step n={1} title="Open Defects">Go to <NavPath items={['Defects']} /> → <strong>+ New Defect</strong>.</Step>
      <Step n={2} title="Fill in the details">
        Enter a clear title, select the severity (<Tag color="red">CRITICAL</Tag> <Tag color="yellow">HIGH</Tag> <Tag color="gray">MEDIUM</Tag>), and link it to the affected project and release.
      </Step>
      <Step n={3} title="Assign and save">Assign to the responsible team member and click Save.</Step>

      <H2>Defect lifecycle</H2>
      <div className="flex items-center gap-2 flex-wrap mb-5 p-4 bg-[#f8fafc] rounded-xl border border-[var(--oqh-border)]">
        {[
          { label: 'OPEN',        color: 'red'    },
          { label: '→',           color: 'gray'   },
          { label: 'IN PROGRESS', color: 'blue'   },
          { label: '→',           color: 'gray'   },
          { label: 'RESOLVED',    color: 'green'  },
          { label: '→',           color: 'gray'   },
          { label: 'CLOSED',      color: 'gray'   },
        ].map((s, i) => (
          s.label === '→'
            ? <ChevronRight key={i} className="w-3.5 h-3.5 text-[#9ca3af]" />
            : <Tag key={i} color={s.color as 'red' | 'blue' | 'green' | 'gray'}>{s.label}</Tag>
        ))}
        <span className="text-[12px] text-[var(--oqh-text-muted)] ml-2">(can also be <Tag color="yellow">REOPENED</Tag>)</span>
      </div>

      <H2>How defects affect release gates</H2>
      <P>
        When you configure a release quality gate with a condition like <em>"Open defects must be fewer than 5"</em>,
        the platform checks the live defect count in real time. As your team resolves defects,
        the gate status updates automatically — no manual refresh needed.
      </P>

      <H2>Filtering and exporting</H2>
      <P>
        Use the filters at the top of the Defects page to narrow by project, severity, status, or
        assignee. Click <strong>Export CSV</strong> to download the current filtered list for
        reporting or sharing outside the platform.
      </P>
    </div>
  );
}

function FlakyTestsSection() {
  return (
    <div>
      <H1>Flaky Tests</H1>
      <Lead>
        A flaky test is one that sometimes passes and sometimes fails on the same code, with no
        changes made. Open Quality Hub detects these automatically and ranks them so your team
        knows which ones to fix first.
      </Lead>

      <H2>How the platform detects flaky tests</H2>
      <P>
        Each test case is tracked across multiple runs in the same environment. When the platform
        sees the same test both pass and fail — without any code change in between — it marks it
        as flaky and calculates how often it fails (the "flakiness rate").
      </P>
      <P>
        A test with a flakiness rate of 60% fails 6 out of every 10 runs. That test is wasting
        your team's time on false alarms every single day.
      </P>

      <ScreenMock title="Flaky Tests — Open Quality Hub">
        <div className="flex gap-3 mb-4">
          <MetricCard icon={AlertTriangle} label="Flaky Tests"   value="12"    change="↑ 3 this week" good={false} />
          <MetricCard icon={TrendingUp}    label="Avg Flakiness" value="34.1%" change="of flaky tests" />
          <MetricCard icon={TestTube2}     label="Affected Runs" value="47"    change="in last 30 days" good={false} />
        </div>
        <SimpleTable
          headers={['Test name', 'Project', 'Flakiness rate', 'First seen']}
          rows={[
            ['testPaymentTimeout',   'Payment Gateway', <Tag color="red">62.5%</Tag>,   '14 days ago'],
            ['loginWithSSORedirect', 'Auth Service',    <Tag color="yellow">41.2%</Tag>, '21 days ago'],
            ['checkoutFlow_step3',   'Customer Portal', <Tag color="yellow">28.0%</Tag>, '8 days ago'],
          ]}
        />
      </ScreenMock>

      <H2>What to do with flaky tests</H2>
      <P>
        Click on any flaky test to see its full history — every pass and fail, with the
        corresponding build and environment. This timeline helps your developers identify what
        changed when the flakiness started (network conditions, test order dependencies, slow
        services, etc.).
      </P>

      <Tip>
        Sort the flaky test list by <strong>Flakiness Rate</strong> descending to prioritise the
        most disruptive ones. Even fixing the top 3 often makes a noticeable difference to your
        daily build stability.
      </Tip>

      <H2>Setting a flaky test alert</H2>
      <P>
        Go to <NavPath items={['Alert Rules']} /> → <strong>+ New Rule</strong>. Set the metric to
        <strong> Flaky Test Count</strong>, operator to <strong>greater than</strong>, and choose
        your threshold (e.g. 5). You will receive a notification every time flakiness exceeds that
        number.
      </P>
    </div>
  );
}

function ReleaseGatesSection() {
  return (
    <div>
      <H1>Release Quality Gates</H1>
      <Lead>
        Before shipping any release, Open Quality Hub computes a Readiness Score so your team
        can decide with confidence whether it is safe to deploy.
      </Lead>

      <H2>What is a Readiness Score?</H2>
      <P>
        It is a single number from 0 to 100 that combines three dimensions of quality:
      </P>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: 'Test quality',  weight: '40%', desc: 'Pass rate and test execution success' },
          { label: 'Defect health', weight: '30%', desc: 'Open defects and critical blockers' },
          { label: 'Coverage',      weight: '30%', desc: 'Test coverage and flaky rate' },
        ].map(c => (
          <div key={c.label} className="border border-[var(--oqh-border)] rounded-xl p-3.5 text-center">
            <p className="text-[22px] font-bold text-[var(--oqh-blue)]">{c.weight}</p>
            <p className="text-[12px] font-semibold text-[var(--oqh-text)] mt-0.5">{c.label}</p>
            <p className="text-[11px] text-[var(--oqh-text-muted)] mt-1 leading-relaxed">{c.desc}</p>
          </div>
        ))}
      </div>

      <ScreenMock title="Release v2.1.0 — Readiness check">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[13px] font-semibold text-[var(--oqh-text)]">Release v2.1.0</p>
            <p className="text-[11px] text-[var(--oqh-text-muted)]">Target: Production · Scheduled Dec 15</p>
          </div>
          <div className="text-right">
            <p className="text-[26px] font-bold text-[#10b981]">87</p>
            <Tag color="green">READY TO SHIP</Tag>
          </div>
        </div>
        <div className="space-y-2">
          {[
            { label: 'Pass Rate ≥ 90%',   actual: '94.2%', pass: true  },
            { label: 'Open Defects ≤ 5',  actual: '3',     pass: true  },
            { label: 'Flaky Tests ≤ 10',  actual: '12',    pass: false },
            { label: 'Coverage ≥ 70%',    actual: '78%',   pass: true  },
          ].map(g => (
            <div key={g.label} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#f8fafc] border border-[var(--oqh-border)]">
              <span className="text-[12.5px] text-[var(--oqh-text)]">{g.label}</span>
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-medium text-[var(--oqh-text-muted)]">{g.actual}</span>
                <Tag color={g.pass ? 'green' : 'red'}>{g.pass ? '✓ PASS' : '✗ FAIL'}</Tag>
              </div>
            </div>
          ))}
        </div>
      </ScreenMock>

      <H2>Setting up quality gates for a release</H2>
      <Step n={1} title="Open the Release">Go to <NavPath items={['Releases']} /> and click on the release you want to gate.</Step>
      <Step n={2} title="Add gate conditions">
        Click <strong>Add Condition</strong>. Choose a metric (e.g. Pass Rate), set the operator
        (≥, ≤, etc.) and your threshold. Add as many conditions as you need.
      </Step>
      <Step n={3} title="Check the score">
        The Readiness Score updates in real time as your team fixes defects and passes more tests.
        When all conditions are green, the score is 100.
      </Step>
      <Step n={4} title="Sign off">
        When the team is happy, click <strong>Sign Off</strong>. This records who approved the
        release and when — a permanent audit trail.
      </Step>

      <Note>
        A release that fails one or more gate conditions can still be shipped — the score is a
        guide, not a hard block. Your team makes the final call.
      </Note>
    </div>
  );
}

function NotificationsSection() {
  return (
    <div>
      <H1>Notifications & Alerts</H1>
      <Lead>
        Stop checking the dashboard manually. Set up notifications so the platform tells
        you the moment something needs your attention.
      </Lead>

      <H2>Step 1 — Add a notification channel</H2>
      <P>
        Go to <NavPath items={['Notification Channels']} /> → <strong>+ Add Channel</strong>.
        Choose your channel type and fill in the connection details:
      </P>

      <SimpleTable
        headers={['Channel', 'What you need']}
        rows={[
          [<span className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> <strong>Email</strong></span>,
           'Your email address. SMTP must be configured by your system administrator.'],
          [<span className="flex items-center gap-2"><MessageSquare className="w-3.5 h-3.5" /> <strong>Slack</strong></span>,
           'A Slack Incoming Webhook URL. Create one at api.slack.com/apps → your workspace → Incoming Webhooks.'],
          [<span className="flex items-center gap-2"><MessageSquare className="w-3.5 h-3.5" /> <strong>Microsoft Teams</strong></span>,
           'A Teams Incoming Webhook URL. Right-click your Teams channel → Connectors → Incoming Webhook → Configure.'],
        ]}
      />

      <P>Select which events you want to receive notifications for:</P>
      <div className="flex flex-wrap gap-2 mb-5">
        {['Test run failed', 'Pass rate drop', 'Flaky test detected', 'Release gate failed', 'Defect created'].map(e => (
          <Tag key={e} color="blue">{e}</Tag>
        ))}
      </div>

      <H2>Step 2 — Create an alert rule</H2>
      <P>
        An alert rule watches a specific metric for a specific project and fires a notification
        when your condition is met.
      </P>

      <ScreenMock title="New Alert Rule">
        <div className="space-y-3 max-w-sm">
          <div>
            <p className="text-[11px] font-semibold text-[var(--oqh-text-muted)] mb-1">Rule name</p>
            <div className="border border-[var(--oqh-border)] rounded-lg px-3 py-2 text-[13px] text-[var(--oqh-text)]">Auth Service — Pass Rate Drop</div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <p className="text-[11px] font-semibold text-[var(--oqh-text-muted)] mb-1">Metric</p>
              <div className="border border-[var(--oqh-border)] rounded-lg px-2 py-2 text-[12px] text-[var(--oqh-text)] bg-[#eff6ff]">Pass Rate</div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--oqh-text-muted)] mb-1">Condition</p>
              <div className="border border-[var(--oqh-border)] rounded-lg px-2 py-2 text-[12px] text-[var(--oqh-text)] bg-[#eff6ff]">drops below</div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--oqh-text-muted)] mb-1">Threshold</p>
              <div className="border border-[var(--oqh-border)] rounded-lg px-2 py-2 text-[12px] text-[var(--oqh-text)] bg-[#eff6ff] font-bold">85%</div>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[var(--oqh-text-muted)] mb-1">Notify via</p>
            <div className="flex gap-2">
              <Tag color="green">✓ Email</Tag>
              <Tag color="green">✓ Slack</Tag>
            </div>
          </div>
          <div className="pt-1">
            <span className="bg-[var(--oqh-blue)] text-white text-[12px] font-semibold px-4 py-2 rounded-lg">Save Rule</span>
          </div>
        </div>
      </ScreenMock>

      <Step n={1} title='Open "Alert Rules"'>
        Go to <NavPath items={['Alert Rules']} /> → <strong>+ New Rule</strong>.
      </Step>
      <Step n={2} title="Choose the project and metric">
        Select the project to watch and the metric: Pass Rate, Flaky Count, Open Defects, or Open Regressions.
      </Step>
      <Step n={3} title="Set your condition">
        Choose the direction (<em>drops below, rises above, equals</em>) and the value that
        should trigger the alert. For pass rates, typical values are 85–95%. For defects, it
        depends on your team's tolerance.
      </Step>
      <Step n={4} title="Select notification channels">
        Tick the channels you want to alert (Email, Slack, Teams). Only channels you have
        already configured appear here.
      </Step>
      <Step n={5} title="Set a cooldown">
        The cooldown prevents the same alert from firing repeatedly if the condition stays
        breached. The default is 60 minutes — meaning after the first notification, you will not
        receive another for the same rule until 60 minutes have passed.
      </Step>

      <H2>Available metrics for alert rules</H2>
      <SimpleTable
        headers={['Metric', 'What it measures', 'Typical threshold']}
        rows={[
          ['Pass Rate',         'Percentage of tests passing in the latest evaluation', 'Below 85% (or your team\'s target)'],
          ['Flaky Test Count',  'Number of tests currently flagged as flaky',           'Above 5 or above 10'],
          ['Open Defects',      'Number of open + in-progress defects',                 '10 or more (adjust per project)'],
          ['Open Regressions',  'Duration regressions detected in the latest run',      'More than 3'],
        ]}
      />

      <H2>Viewing past alert history</H2>
      <P>
        On the <NavPath items={['Alert Rules']} /> page, click any rule to see every time it has
        fired, what the actual value was, and whether the notification was delivered successfully.
      </P>

      <Note>
        If you are not receiving email notifications, ask your system administrator to verify that
        SMTP settings are configured in the application. Slack and Teams webhooks work without
        any server configuration beyond the URL you provide.
      </Note>
    </div>
  );
}

function ReportsSection() {
  return (
    <div>
      <H1>Scheduled Reports</H1>
      <Lead>
        Automatically generate and deliver quality summary reports to your inbox or Slack channel
        — daily, weekly, or monthly — without lifting a finger.
      </Lead>

      <H2>Setting up a scheduled report</H2>

      <Step n={1} title="Go to Scheduled Reports">
        Click <NavPath items={['Scheduled Reports']} /> → <strong>+ New Report</strong>.
      </Step>
      <Step n={2} title="Choose what to report on">
        Select the project (or leave blank for a report across all projects) and the report type:
        <ul className="list-disc list-inside mt-1 space-y-0.5 text-[13px] text-[#374151]">
          <li><strong>Quality Summary</strong> — pass rates, defect counts, flaky tests, top failures</li>
          <li><strong>Test Trends</strong> — how quality metrics have changed over the period</li>
        </ul>
      </Step>
      <Step n={3} title="Set the frequency">
        Choose Daily, Weekly, or Monthly. The report runs automatically at the scheduled time.
      </Step>
      <Step n={4} title="Choose how to deliver it">
        Enable <strong>Send Email</strong> and/or <strong>Send to Slack</strong>. The report is
        attached as a PDF. You must have the corresponding channel configured first.
      </Step>
      <Step n={5} title="Save and test">
        Click Save. Use <strong>Run Now</strong> to generate and deliver the report immediately
        — useful for checking it looks right before your first scheduled delivery.
      </Step>

      <ScreenMock title="Scheduled Reports — Open Quality Hub">
        <div className="space-y-3">
          {[
            { name: 'Weekly Auth Service Quality Summary',  freq: 'Weekly',  next: 'in 3 days',  channels: ['Email'],          enabled: true  },
            { name: 'Monthly Platform Quality Scorecard',   freq: 'Monthly', next: 'in 22 days', channels: ['Email', 'Slack'],  enabled: true  },
            { name: 'Daily Payment Gateway Test Trends',    freq: 'Daily',   next: 'in 16 hours',channels: ['Email'],          enabled: false },
          ].map(r => (
            <div key={r.name} className="flex items-center justify-between border border-[var(--oqh-border)] rounded-xl px-4 py-3">
              <div>
                <p className="text-[13px] font-semibold text-[var(--oqh-text)]">{r.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Tag color="gray">{r.freq}</Tag>
                  <span className="flex items-center gap-1 text-[11px] text-[var(--oqh-text-muted)]">
                    <Clock className="w-3 h-3" /> Next: {r.next}
                  </span>
                  {r.channels.map(c => (
                    <span key={c} className="flex items-center gap-1 text-[11px] text-[#3b82f6]">
                      {c === 'Email' ? <Mail className="w-3 h-3" /> : <MessageSquare className="w-3 h-3" />} {c}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#9ca3af]" />
                <Tag color={r.enabled ? 'green' : 'gray'}>{r.enabled ? 'Active' : 'Paused'}</Tag>
              </div>
            </div>
          ))}
        </div>
      </ScreenMock>

      <H2>Downloading past reports</H2>
      <P>
        Every generated report is stored in the platform. Click the
        <span className="inline-flex items-center gap-1 mx-1 text-[12px] text-[var(--oqh-text-muted)]">
          <Download className="w-3.5 h-3.5" /> download
        </span>
        icon on any report row to open the history and download any previous PDF.
      </P>

      <H2>Pausing a report</H2>
      <P>
        Open the report settings and toggle <strong>Enabled</strong> off. The report will
        stop running until you turn it back on. Your configuration and history are preserved.
      </P>

      <Tip>
        Monthly quality scorecards are a great way to keep senior management informed without
        any manual effort. Set one up once and it delivers itself.
      </Tip>
    </div>
  );
}

function TeamsUsersSection() {
  return (
    <div>
      <H1>Teams & Users</H1>
      <Lead>
        Organise your people into teams, assign them to projects, and control what each
        person can see and do with role-based access.
      </Lead>

      <H2>Roles</H2>
      <SimpleTable
        headers={['Role', 'What they can do']}
        rows={[
          [<strong>Admin</strong>,       'Full access to all features, settings, users, and data.'],
          [<strong>QA Manager</strong>,  'Manage projects, releases, defects, quality gates, and reports. Cannot manage users or system settings.'],
          [<strong>QA Engineer</strong>, 'Import test results, create defects, view all analytics. Cannot change release gates or manage users.'],
          [<strong>Developer</strong>,   'View test results and defects for their assigned projects. Read-only access to analytics.'],
          [<strong>Viewer</strong>,      'Read-only access to dashboards and reports. Cannot make any changes.'],
        ]}
      />

      <H2>Inviting a new user</H2>
      <Step n={1} title="Go to Users">Navigate to <NavPath items={['Users']} /> in the left menu.</Step>
      <Step n={2} title="Click + New User">Fill in the name, email address, and select a role.</Step>
      <Step n={3} title="Save">The user receives an email to set their password and log in.</Step>

      <H2>Assigning users to teams</H2>
      <Step n={1} title="Open the Team">Go to <NavPath items={['Teams']} /> and click on the team name.</Step>
      <Step n={2} title="Add members">Click <strong>+ Add Member</strong>, search for the user, and select their role within the team.</Step>

      <Tip>
        Projects inherit visibility from teams. If a user is a member of a team, they can see
        all projects owned by that team according to their role permissions.
      </Tip>

      <H2>Changing a user's role</H2>
      <P>
        Go to <NavPath items={['Users']} />, find the user, click <Settings className="w-3.5 h-3.5 inline" /> and select <strong>Edit</strong>. Change the role and save. The change takes effect at their next login.
      </P>

      <H2>Deactivating a user</H2>
      <P>
        Open the user's settings and click <strong>Deactivate</strong>. The user's data is
        preserved but they can no longer log in. This is the recommended approach when
        someone leaves the team.
      </P>
    </div>
  );
}

function IntegrationsSection() {
  return (
    <div>
      <H1>Connecting Your Tools</H1>
      <Lead>
        Connect Open Quality Hub to GitHub, GitLab, Jenkins, Jira, and your notification tools
        so test results and defects flow in automatically.
      </Lead>

      <H2>Setting up a CI/CD integration</H2>
      <P>Go to <NavPath items={['Integrations']} /> and click on your CI tool to get started.</P>

      <H3>GitHub Actions</H3>
      <Step n={1} title="Click GitHub in Integrations">Copy the webhook URL and signing secret shown on the page.</Step>
      <Step n={2} title="Add a step in your workflow YAML">
        After your test step, add an action that posts your test results file to the webhook URL.
        The integration page shows the exact YAML snippet to paste.
      </Step>
      <Step n={3} title="Add the secret to GitHub">
        Go to your repository Settings → Secrets → New secret. Name it <code className="bg-[#f3f4f6] text-[12px] px-1.5 py-0.5 rounded">OQH_WEBHOOK_SECRET</code> and paste the value.
      </Step>

      <H3>Jenkins</H3>
      <Step n={1} title="Install the OQH plugin">In Jenkins → Manage Jenkins → Plugin Manager, search for "Open Quality Hub" and install.</Step>
      <Step n={2} title="Configure the webhook">In your Jenkins pipeline, add a post-build action "Publish to Open Quality Hub". Enter the webhook URL and secret from the Integrations page.</Step>

      <H3>GitLab CI</H3>
      <P>Add the webhook URL as a GitLab project variable and call it in your <code className="bg-[#f3f4f6] text-[12px] px-1.5 py-0.5 rounded">.gitlab-ci.yml</code> after-script. The Integrations page has a ready-to-use template.</P>

      <H2>Connecting Slack</H2>
      <Step n={1} title="Create an Incoming Webhook in Slack">
        Go to <strong>api.slack.com/apps</strong> → select your workspace → <strong>Incoming Webhooks</strong> → Activate → Add New Webhook to Workspace. Choose the channel and copy the URL.
      </Step>
      <Step n={2} title="Add the channel in Open Quality Hub">
        Go to <NavPath items={['Notification Channels']} /> → <strong>+ Add Channel</strong> → Slack. Paste the URL and save.
      </Step>
      <Step n={3} title="Test the connection">Click <strong>Test</strong> next to the channel. You should see a test message in your Slack channel within seconds.</Step>

      <H2>Connecting Microsoft Teams</H2>
      <Step n={1} title="Create an Incoming Webhook in Teams">
        Right-click the Teams channel → <strong>Connectors</strong> → search "Incoming Webhook" → <strong>Configure</strong>. Give it a name and copy the URL.
      </Step>
      <Step n={2} title="Add the channel in Open Quality Hub">
        Go to <NavPath items={['Notification Channels']} /> → <strong>+ Add Channel</strong> → Teams. Paste the URL and save.
      </Step>

      <Note>
        Teams webhook URLs must start with <strong>https://outlook.webhook.office.com/</strong>.
        The platform will reject any other URL for security reasons.
      </Note>

      <H2>Jira integration</H2>
      <P>
        When the Jira integration is active, defects created in Open Quality Hub are automatically
        synced to Jira as issues. Status changes in either system are reflected in the other.
      </P>
      <P>
        Go to <NavPath items={['Integrations']} /> → Jira → enter your Jira base URL, project key, and API token.
      </P>
    </div>
  );
}

function FaqSection() {
  const faqs = [
    {
      q: 'I set up the webhook but results are not appearing. What should I check?',
      a: 'First, verify the webhook URL and secret are correct in your CI configuration. Then check the Integrations page — it shows the status of recent webhook calls and any error messages. The most common issue is a wrong secret or a file format that does not match the selected framework.',
    },
    {
      q: 'Why am I not receiving email notifications?',
      a: 'Email notifications require SMTP to be configured on the server. Contact your system administrator to confirm SMTP settings are in place. Once configured, you can test delivery by clicking Test next to your email channel on the Notification Channels page.',
    },
    {
      q: 'How often does the platform check alert rules?',
      a: 'Alert rules are evaluated automatically every 15 minutes. After an alert fires, it will not fire again for the same rule until the cooldown period you configured has elapsed (default: 60 minutes).',
    },
    {
      q: 'Can I have multiple projects sending results to the same instance?',
      a: 'Yes. Each project has its own integration configuration with its own webhook URL. Results from different projects are kept completely separate.',
    },
    {
      q: 'What happens to my historical data if I disable a project?',
      a: 'Disabling or deleting a project hides it from the UI but does not permanently delete any data. Contact your administrator if you need to restore a project.',
    },
    {
      q: 'Can I export data for use in other tools?',
      a: 'Yes. Most list pages (Test Runs, Defects, Flaky Tests) have an Export CSV button that downloads the current filtered view. Scheduled Reports generate PDF summaries. For more advanced integrations, the REST API is available — see your Integrations page for the base URL.',
    },
    {
      q: 'The readiness score is below 100 but we still want to ship. Can we?',
      a: 'Yes. The readiness score is a decision-support tool, not a hard block. Your release manager can sign off on a release at any score. The sign-off is recorded with a timestamp and reason for the full audit trail.',
    },
    {
      q: 'How do I get support or report a problem?',
      a: 'Open an issue on GitHub at github.com/saadfikri/OpenQualityHub or contact the team at contact@openqualityhub.org for enterprise support.',
    },
  ];

  return (
    <div>
      <H1>Frequently Asked Questions</H1>
      <Lead>
        Quick answers to the most common questions from new users.
      </Lead>
      <div className="space-y-4">
        {faqs.map(({ q, a }) => (
          <div key={q} className="border border-[var(--oqh-border)] rounded-2xl p-5">
            <p className="text-[13.5px] font-semibold text-[var(--oqh-text)] mb-2">{q}</p>
            <p className="text-[13px] text-[#374151] leading-relaxed">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Renderer map ─────────────────────────────────────────────────────────────

const SECTION_MAP: Record<SectionId, () => React.ReactElement> = {
  'overview':        OverviewSection,
  'getting-started': GettingStartedSection,
  'test-runs':       TestRunsSection,
  'dashboard':       DashboardSection,
  'defects':         DefectsSection,
  'flaky-tests':     FlakyTestsSection,
  'release-gates':   ReleaseGatesSection,
  'notifications':   NotificationsSection,
  'reports':         ReportsSection,
  'teams-users':     TeamsUsersSection,
  'integrations':    IntegrationsSection,
  'faq':             FaqSection,
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export function DocsPage() {
  const [active, setActive] = useState<SectionId>('overview');
  const Content = SECTION_MAP[active];

  return (
    <div className="flex gap-0 min-h-full -m-6">
      {/* Sidebar nav */}
      <aside className="w-56 flex-shrink-0 border-r border-[var(--oqh-border)] bg-[#f8fafc] py-6 px-3 sticky top-0 self-start h-screen overflow-y-auto">
        <div className="mb-5 px-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--oqh-blue)]" />
            <span className="text-[11.5px] font-semibold text-[var(--oqh-text)] uppercase tracking-widest">Documentation</span>
          </div>
        </div>
        <nav className="space-y-0.5">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={cn(
                'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-[12.5px] font-medium transition-colors',
                active === id
                  ? 'bg-[var(--oqh-active-bg)] text-[#105EC7]'
                  : 'text-[#48586E] hover:bg-gray-100 hover:text-[var(--oqh-text)]',
              )}
            >
              <Icon className={cn('w-3.5 h-3.5 flex-shrink-0', active === id ? 'text-[var(--oqh-blue)]' : 'text-[#64758A]')} />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Content */}
      <main className="flex-1 min-w-0 py-8 px-10 max-w-3xl">
        <Content />

        {/* Prev / next */}
        <div className="mt-10 pt-6 border-t border-[var(--oqh-border)] flex justify-between">
          {(() => {
            const idx = SECTIONS.findIndex(s => s.id === active);
            const prev = idx > 0 ? SECTIONS[idx - 1] : null;
            const next = idx < SECTIONS.length - 1 ? SECTIONS[idx + 1] : null;
            return (
              <>
                <div>
                  {prev && (
                    <button onClick={() => setActive(prev.id)} className="text-[12.5px] text-[var(--oqh-blue)] hover:underline">
                      ← {prev.label}
                    </button>
                  )}
                </div>
                <div>
                  {next && (
                    <button onClick={() => setActive(next.id)} className="text-[12.5px] text-[var(--oqh-blue)] hover:underline">
                      {next.label} →
                    </button>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      </main>
    </div>
  );
}

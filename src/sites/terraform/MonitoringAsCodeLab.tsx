import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Lock,
  Radio,
  Server,
  Zap,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface ServicePreset {
  name: string;
  domain: string;
  slug: string;
}

const PRESETS: ServicePreset[] = [
  { name: 'Acme Core API', domain: 'api.acme.dev', slug: 'acme-api' },
  { name: 'Checkout Engine', domain: 'checkout.shop.io', slug: 'checkout' },
  { name: 'Payments Gateway', domain: 'pay.fintech.app', slug: 'payments' },
];

export default function MonitoringAsCodeLab() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [webApiMonitor, setWebApiMonitor] = useState(true);
  const [sslExpiryCheck, setSslExpiryCheck] = useState(true);
  const [statusPage, setStatusPage] = useState(true);
  const [onCallEscalation, setOnCallEscalation] = useState(true);
  const [outageActive, setOutageActive] = useState(false);
  const [copied, setCopied] = useState(false);

  const preset = PRESETS[presetIdx];

  const handleReset = () => {
    setPresetIdx(0);
    setWebApiMonitor(true);
    setSslExpiryCheck(true);
    setStatusPage(true);
    setOnCallEscalation(true);
    setOutageActive(false);
  };

  const resourceCount =
    (webApiMonitor ? 1 : 0) +
    (sslExpiryCheck ? 1 : 0) +
    (statusPage ? 1 + (webApiMonitor ? 1 : 0) : 0) +
    (onCallEscalation ? 2 : 0);

  const generatedHcl = useMemo(() => {
    const blocks: string[] = [];

    blocks.push(`terraform {
  required_providers {
    oneuptime = {
      source  = "oneuptime/oneuptime"
      version = "~> 1.4"
    }
  }
}

provider "oneuptime" {
  api_key    = var.oneuptime_api_key
  project_id = var.oneuptime_project_id
}`);

    if (webApiMonitor) {
      blocks.push(`resource "oneuptime_monitor" "api_health" {
  name         = "${preset.name} Health Check"
  monitor_type = "API"
  url          = "https://${preset.domain}/healthz"
  interval     = "*/1 * * * *" # Check every 1 minute
  method       = "GET"
  expected_status_code = 200
}`);
    }

    if (sslExpiryCheck) {
      blocks.push(`resource "oneuptime_monitor" "ssl_cert" {
  name                 = "${preset.name} TLS Certificate"
  monitor_type         = "SSL Certificate"
  hostname             = "${preset.domain}"
  port                 = 443
  alert_before_days    = 14 # Warn 2 weeks before expiry
}`);
    }

    if (statusPage) {
      blocks.push(`resource "oneuptime_status_page" "public" {
  name          = "${preset.name} Status"
  page_title    = "${preset.name} System Status"
  custom_domain = "status.${preset.domain.split('.').slice(-2).join('.')}"
  is_public     = true
}`);

      if (webApiMonitor) {
        blocks.push(`resource "oneuptime_status_page_resource" "api_link" {
  status_page_id = oneuptime_status_page.public.id
  monitor_id     = oneuptime_monitor.api_health.id
  display_name   = "${preset.name}"
}`);
      }
    }

    if (onCallEscalation) {
      blocks.push(`resource "oneuptime_on_call_duty_policy" "p1_sre" {
  name        = "P1 Production SRE Escalation"
  description = "Pages primary engineer via Call/SMS, escalates after 5m"
}

resource "oneuptime_alert_rule" "p1_trigger" {
  name                  = "${preset.slug}-p1-incident"
  severity              = "Critical"
  on_call_duty_policy_id = oneuptime_on_call_duty_policy.p1_sre.id
  monitor_ids           = [${
    [
      webApiMonitor ? 'oneuptime_monitor.api_health.id' : null,
      sslExpiryCheck ? 'oneuptime_monitor.ssl_cert.id' : null,
    ]
      .filter(Boolean)
      .join(', ') || '# enable a monitor above'
  }]
}`);
    }

    if (statusPage) {
      blocks.push(`output "status_page_url" {
  value = "https://\${oneuptime_status_page.public.custom_domain}"
}`);
    }

    return blocks.join('\n\n');
  }, [preset, webApiMonitor, sslExpiryCheck, statusPage, onCallEscalation]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedHcl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggles = [
    {
      id: 'api',
      label: 'Web API Monitor',
      resource: 'oneuptime_monitor.api_health',
      desc: 'Synthetic HTTP 200 check every 60s',
      checked: webApiMonitor,
      onChange: () => setWebApiMonitor((v) => !v),
      icon: Activity,
    },
    {
      id: 'ssl',
      label: 'SSL Cert Expiry Check',
      resource: 'oneuptime_monitor.ssl_cert',
      desc: 'Alerts 14 days before TLS renewal lapse',
      checked: sslExpiryCheck,
      onChange: () => setSslExpiryCheck((v) => !v),
      icon: Lock,
    },
    {
      id: 'status',
      label: 'Public Status Page',
      resource: 'oneuptime_status_page.public',
      desc: 'Live customer-facing status portal',
      checked: statusPage,
      onChange: () => setStatusPage((v) => !v),
      icon: Globe,
    },
    {
      id: 'oncall',
      label: 'P1 On-Call Escalation',
      resource: 'oneuptime_on_call_duty_policy.p1_sre',
      desc: 'Auto-pages primary SRE via Call/SMS/Slack',
      checked: onCallEscalation,
      onChange: () => setOnCallEscalation((v) => !v),
      icon: Bell,
    },
  ];

  const hasAnyMonitor = webApiMonitor || sslExpiryCheck;
  const alertReachesStatus = outageActive && webApiMonitor && statusPage;
  const alertReachesOnCall = outageActive && hasAnyMonitor && onCallEscalation;

  return (
    <InteractiveLab
      title="Monitoring-as-Code Builder (OneUptime Provider)"
      subtitle="Toggle observability components to compose your live reliability topology and copy production-ready Terraform HCL."
      badge="Lab 5 · Monitoring as Code"
      onReset={handleReset}
      controls={
        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px]">
          {PRESETS.map((p, idx) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => setPresetIdx(idx)}
              className={`rounded-md px-2 py-1 font-mono transition cursor-pointer ${
                idx === presetIdx
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-700'
              }`}
            >
              {p.slug}
            </button>
          ))}
        </div>
      }
    >
      {/* Component Toggle Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5">
        {toggles.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onChange}
              className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition cursor-pointer ${
                item.checked
                  ? 'border-purple-500/70 bg-purple-50/70 dark:bg-purple-950/35 ring-1 ring-purple-500/20'
                  : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-70 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    item.checked
                      ? 'bg-purple-600 text-white'
                      : 'bg-zinc-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    item.checked
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {item.checked ? 'ENABLED' : 'OFF'}
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {item.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Live Topology Diagram + Dynamic HCL Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Live Topology Canvas */}
        <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Live Observability Topology
              </div>
              <div className="font-mono text-[10.5px] text-slate-500">
                {resourceCount} OneUptime Terraform resource{resourceCount === 1 ? '' : 's'} wired
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOutageActive((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold transition cursor-pointer ${
                outageActive
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {outageActive ? 'Restore 200 OK' : 'Simulate HTTP 503 Outage'}
            </button>
          </div>

          <svg
            viewBox="0 0 430 230"
            className="w-full h-auto select-none my-1"
            role="img"
            aria-label="Live OneUptime Monitoring as Code topology"
          >
            {/* Edges: App -> Monitors */}
            {webApiMonitor && (
              <path
                d="M 118 115 C 145 115, 145 64, 170 64"
                fill="none"
                strokeWidth={2.2}
                strokeDasharray="6 5"
                className={
                  outageActive
                    ? 'stroke-rose-500 animate-dash-flow'
                    : 'stroke-purple-500/80 animate-dash-flow-slow'
                }
              />
            )}
            {sslExpiryCheck && (
              <path
                d="M 118 115 C 145 115, 145 166, 170 166"
                fill="none"
                strokeWidth={2.2}
                strokeDasharray="6 5"
                className="stroke-indigo-500/80 animate-dash-flow-slow"
              />
            )}

            {/* Edges: Monitors -> Status Page / On-Call */}
            {webApiMonitor && statusPage && (
              <path
                d="M 284 64 C 304 64, 304 64, 320 64"
                fill="none"
                strokeWidth={2.2}
                strokeDasharray="5 4"
                className={
                  alertReachesStatus
                    ? 'stroke-rose-500 animate-dash-flow'
                    : 'stroke-emerald-500/75 animate-dash-flow-slow'
                }
              />
            )}
            {webApiMonitor && onCallEscalation && (
              <path
                d="M 284 64 C 304 64, 304 166, 320 166"
                fill="none"
                strokeWidth={2.2}
                strokeDasharray="5 4"
                className={
                  alertReachesOnCall
                    ? 'stroke-rose-500 animate-dash-flow'
                    : 'stroke-emerald-500/75 animate-dash-flow-slow'
                }
              />
            )}
            {sslExpiryCheck && onCallEscalation && (
              <path
                d="M 284 166 C 304 166, 304 166, 320 166"
                fill="none"
                strokeWidth={2}
                strokeDasharray="5 4"
                className="stroke-indigo-400/70 animate-dash-flow-slow"
              />
            )}

            {/* Left Node: Production App */}
            <g transform="translate(8, 82)">
              <rect
                x={0}
                y={0}
                width={110}
                height={66}
                rx={12}
                className={
                  outageActive
                    ? 'fill-rose-50 dark:fill-rose-950/60 stroke-rose-500'
                    : 'fill-white dark:fill-slate-900 stroke-purple-500/70'
                }
                strokeWidth={1.8}
              />
              <foreignObject x={0} y={0} width={110} height={66}>
                <div className="flex h-full flex-col justify-between p-2.5">
                  <div className="flex items-center gap-1.5">
                    <Server
                      className={`h-3.5 w-3.5 shrink-0 ${
                        outageActive ? 'text-rose-500' : 'text-purple-500'
                      }`}
                    />
                    <span className="truncate text-[10.5px] font-bold text-slate-900 dark:text-white">
                      {preset.slug}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[8.5px] text-slate-500">
                    {preset.domain}
                  </div>
                  <span
                    className={`inline-block w-fit rounded px-1.5 py-0.5 font-mono text-[8px] font-bold ${
                      outageActive
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {outageActive ? 'HTTP 503 DOWN' : 'HTTP 200 OK'}
                  </span>
                </div>
              </foreignObject>
            </g>

            {/* Middle Top: API Monitor */}
            <g transform="translate(170, 32)" opacity={webApiMonitor ? 1 : 0.3}>
              <rect
                x={0}
                y={0}
                width={114}
                height={64}
                rx={12}
                className={
                  outageActive && webApiMonitor
                    ? 'fill-rose-50 dark:fill-rose-950/60 stroke-rose-500'
                    : webApiMonitor
                      ? 'fill-purple-50/70 dark:fill-purple-950/40 stroke-purple-500'
                      : 'fill-zinc-100 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
                }
                strokeWidth={1.6}
                strokeDasharray={webApiMonitor ? undefined : '4 3'}
              />
              <foreignObject x={0} y={0} width={114} height={64}>
                <div className="flex h-full flex-col justify-between p-2.5">
                  <div className="flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 shrink-0 text-purple-600 dark:text-purple-400" />
                    <span className="truncate text-[10px] font-bold text-slate-900 dark:text-white">
                      API Monitor
                    </span>
                  </div>
                  <div className="truncate font-mono text-[8.5px] text-slate-500">
                    /healthz · 1m
                  </div>
                  <span className="font-mono text-[8px] font-bold text-slate-600 dark:text-slate-300">
                    {!webApiMonitor
                      ? 'disabled'
                      : outageActive
                        ? 'ALERT TRIGGERED!'
                        : 'healthy ✓'}
                  </span>
                </div>
              </foreignObject>
            </g>

            {/* Middle Bottom: SSL Check */}
            <g transform="translate(170, 134)" opacity={sslExpiryCheck ? 1 : 0.3}>
              <rect
                x={0}
                y={0}
                width={114}
                height={64}
                rx={12}
                className={
                  sslExpiryCheck
                    ? 'fill-indigo-50/70 dark:fill-indigo-950/40 stroke-indigo-500'
                    : 'fill-zinc-100 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
                }
                strokeWidth={1.6}
                strokeDasharray={sslExpiryCheck ? undefined : '4 3'}
              />
              <foreignObject x={0} y={0} width={114} height={64}>
                <div className="flex h-full flex-col justify-between p-2.5">
                  <div className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <span className="truncate text-[10px] font-bold text-slate-900 dark:text-white">
                      SSL Expiry
                    </span>
                  </div>
                  <div className="truncate font-mono text-[8.5px] text-slate-500">
                    TLS :443 · 14d
                  </div>
                  <span className="font-mono text-[8px] font-bold text-emerald-600 dark:text-emerald-400">
                    {sslExpiryCheck ? 'Valid (68d left)' : 'disabled'}
                  </span>
                </div>
              </foreignObject>
            </g>

            {/* Right Top: Status Page */}
            <g transform="translate(320, 32)" opacity={statusPage ? 1 : 0.3}>
              <rect
                x={0}
                y={0}
                width={102}
                height={64}
                rx={12}
                className={
                  alertReachesStatus
                    ? 'fill-amber-50 dark:fill-amber-950/60 stroke-amber-500'
                    : statusPage
                      ? 'fill-emerald-50/60 dark:fill-emerald-950/35 stroke-emerald-500'
                      : 'fill-zinc-100 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
                }
                strokeWidth={1.6}
                strokeDasharray={statusPage ? undefined : '4 3'}
              />
              <foreignObject x={0} y={0} width={102} height={64}>
                <div className="flex h-full flex-col justify-between p-2">
                  <div className="flex items-center gap-1">
                    <Globe className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate text-[9.5px] font-bold text-slate-900 dark:text-white">
                      Status Page
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[8px] font-bold ${
                      alertReachesStatus
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {!statusPage
                      ? 'disabled'
                      : alertReachesStatus
                        ? 'Degraded!'
                        : 'All Operational'}
                  </span>
                </div>
              </foreignObject>
            </g>

            {/* Right Bottom: P1 On-Call */}
            <g transform="translate(320, 134)" opacity={onCallEscalation ? 1 : 0.3}>
              <rect
                x={0}
                y={0}
                width={102}
                height={64}
                rx={12}
                className={
                  alertReachesOnCall
                    ? 'fill-rose-50 dark:fill-rose-950/70 stroke-rose-500'
                    : onCallEscalation
                      ? 'fill-emerald-50/60 dark:fill-emerald-950/35 stroke-emerald-500'
                      : 'fill-zinc-100 dark:fill-slate-900 stroke-zinc-300 dark:stroke-slate-700'
                }
                strokeWidth={1.6}
                strokeDasharray={onCallEscalation ? undefined : '4 3'}
              />
              <foreignObject x={0} y={0} width={102} height={64}>
                <div className="flex h-full flex-col justify-between p-2">
                  <div className="flex items-center gap-1">
                    <Bell className="h-3 w-3 shrink-0 text-rose-500" />
                    <span className="truncate text-[9.5px] font-bold text-slate-900 dark:text-white">
                      P1 On-Call
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[8px] font-bold ${
                      alertReachesOnCall
                        ? 'text-rose-600 dark:text-rose-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {!onCallEscalation
                      ? 'disabled'
                      : alertReachesOnCall
                        ? 'PAGING SRE!'
                        : 'Standby ✓'}
                  </span>
                </div>
              </foreignObject>
            </g>
          </svg>

          {/* Outage feedback banner */}
          <motion.div
            layout
            className={`mt-2 rounded-xl border p-3 text-xs flex items-start gap-2 ${
              !outageActive
                ? 'border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                : alertReachesOnCall
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-500/50 bg-rose-500/12 text-rose-900 dark:text-rose-200'
            }`}
          >
            {!outageActive ? (
              <>
                <Radio className="h-4 w-4 shrink-0 text-purple-500 mt-0.5" />
                <span>
                  Click <strong>&quot;Simulate HTTP 503 Outage&quot;</strong> to test whether your
                  Terraform-managed monitors catch failures and page On-Call automatically!
                </span>
              </>
            ) : alertReachesOnCall ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                <span>
                  <strong>Caught in &lt;60s!</strong> <code>oneuptime_monitor.api_health</code>{' '}
                  detected HTTP 503, triggered <code>P1 On-Call</code>
                  {alertReachesStatus ? ', and auto-updated the public Status Page!' : '.'}
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                <span>
                  <strong>Silent outage!</strong> Enable both <strong>Web API Monitor</strong> and{' '}
                  <strong>P1 On-Call Escalation</strong> above so customers aren’t your monitoring
                  system!
                </span>
              </>
            )}
          </motion.div>
        </div>

        {/* Live Copyable HCL Preview */}
        <div className="lg:col-span-6 overflow-hidden rounded-xl border border-slate-800 bg-[#0b101d] flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-purple-300">monitoring.tf</span>
              <span className="rounded bg-purple-500/20 px-1.5 py-0.5 font-mono text-[10px] text-purple-200">
                {generatedHcl.split('\n').length} lines
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? 'Copied HCL' : 'Copy HCL'}
            </button>
          </div>
          <pre className="max-h-[370px] flex-1 overflow-auto p-4 font-mono text-[11.5px] leading-5 text-slate-200">
            <code>{generatedHcl}</code>
          </pre>
        </div>
      </div>
    </InteractiveLab>
  );
}

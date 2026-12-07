import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Check,
  Copy,
  Cpu,
  FileCode2,
  Filter,
  Flame,
  Lock,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

interface ReceiverState {
  otlp: boolean;
  prometheus: boolean;
  hostmetrics: boolean;
}

interface ProcessorState {
  memoryLimiter: boolean;
  piiRedaction: boolean;
  tailSampling: boolean;
  batch: boolean;
}

interface ExporterState {
  oneuptime: boolean;
  debug: boolean;
}

function generateCollectorYaml(
  receivers: ReceiverState,
  processors: ProcessorState,
  exporters: ExporterState,
): string {
  const lines: string[] = [];

  // Receivers
  lines.push('receivers:');
  if (receivers.otlp) {
    lines.push('  otlp:');
    lines.push('    protocols:');
    lines.push('      grpc:');
    lines.push('        endpoint: 0.0.0.0:4317');
    lines.push('      http:');
    lines.push('        endpoint: 0.0.0.0:4318');
  }
  if (receivers.prometheus) {
    lines.push('  prometheus:');
    lines.push('    config:');
    lines.push('      scrape_configs:');
    lines.push('        - job_name: "app-metrics"');
    lines.push('          scrape_interval: 15s');
    lines.push('          static_configs:');
    lines.push('            - targets: ["checkout-service:9090"]');
  }
  if (receivers.hostmetrics) {
    lines.push('  hostmetrics:');
    lines.push('    collection_interval: 30s');
    lines.push('    scrapers:');
    lines.push('      cpu: {}');
    lines.push('      memory: {}');
    lines.push('      disk: {}');
  }

  // Processors
  const hasAnyProcessor =
    processors.memoryLimiter ||
    processors.piiRedaction ||
    processors.tailSampling ||
    processors.batch;

  if (hasAnyProcessor) {
    lines.push('');
    lines.push('processors:');
    if (processors.memoryLimiter) {
      lines.push('  memory_limiter:');
      lines.push('    check_interval: 1s');
      lines.push('    limit_mib: 1024');
      lines.push('    spike_limit_mib: 256');
    }
    if (processors.piiRedaction) {
      lines.push('  attributes/pii:');
      lines.push('    actions:');
      lines.push('      - key: user.email');
      lines.push('        value: "[REDACTED]"');
      lines.push('        action: update');
      lines.push('      - key: http.request.header.authorization');
      lines.push('        action: delete');
      lines.push('      - key: credit_card.number');
      lines.push('        action: delete');
    }
    if (processors.tailSampling) {
      lines.push('  tail_sampling:');
      lines.push('    decision_wait: 10s');
      lines.push('    policies:');
      lines.push('      - name: keep-errors');
      lines.push('        type: status_code');
      lines.push('        status_code: { status_codes: [ERROR] }');
      lines.push('      - name: keep-slow-traces');
      lines.push('        type: latency');
      lines.push('        latency: { threshold_ms: 500 }');
      lines.push('      - name: sample-healthy');
      lines.push('        type: probabilistic');
      lines.push('        probabilistic: { sampling_percentage: 10 }');
    }
    if (processors.batch) {
      lines.push('  batch:');
      lines.push('    send_batch_size: 512');
      lines.push('    timeout: 5s');
    }
  }

  // Exporters
  lines.push('');
  lines.push('exporters:');
  if (exporters.oneuptime) {
    lines.push('  otlphttp/oneuptime:');
    lines.push('    endpoint: "https://oneuptime.com/otlp"');
    lines.push('    compression: gzip');
    lines.push('    headers:');
    lines.push('      x-oneuptime-token: "${env:ONEUPTIME_INGEST_TOKEN}"');
  }
  if (exporters.debug) {
    lines.push('  debug:');
    lines.push('    verbosity: basic');
  }

  // Service pipelines (best-practice ordering: memory_limiter -> transform/pii -> tail_sampling -> batch)
  const activeExporters: string[] = [];
  if (exporters.oneuptime) activeExporters.push('otlphttp/oneuptime');
  if (exporters.debug) activeExporters.push('debug');

  const traceProcessors: string[] = [];
  if (processors.memoryLimiter) traceProcessors.push('memory_limiter');
  if (processors.piiRedaction) traceProcessors.push('attributes/pii');
  if (processors.tailSampling) traceProcessors.push('tail_sampling');
  if (processors.batch) traceProcessors.push('batch');

  const metricReceivers: string[] = [];
  if (receivers.otlp) metricReceivers.push('otlp');
  if (receivers.prometheus) metricReceivers.push('prometheus');
  if (receivers.hostmetrics) metricReceivers.push('hostmetrics');

  const metricProcessors: string[] = [];
  if (processors.memoryLimiter) metricProcessors.push('memory_limiter');
  if (processors.batch) metricProcessors.push('batch');

  lines.push('');
  lines.push('service:');
  lines.push('  pipelines:');
  if (receivers.otlp) {
    lines.push('    traces:');
    lines.push('      receivers: [otlp]');
    lines.push(`      processors: [${traceProcessors.join(', ')}]`);
    lines.push(`      exporters: [${activeExporters.join(', ')}]`);
  }
  if (metricReceivers.length > 0) {
    lines.push('    metrics:');
    lines.push(`      receivers: [${metricReceivers.join(', ')}]`);
    lines.push(`      processors: [${metricProcessors.join(', ')}]`);
    lines.push(`      exporters: [${activeExporters.join(', ')}]`);
  }
  if (receivers.otlp) {
    const logProcessors: string[] = [];
    if (processors.memoryLimiter) logProcessors.push('memory_limiter');
    if (processors.piiRedaction) logProcessors.push('attributes/pii');
    if (processors.batch) logProcessors.push('batch');
    lines.push('    logs:');
    lines.push('      receivers: [otlp]');
    lines.push(`      processors: [${logProcessors.join(', ')}]`);
    lines.push(`      exporters: [${activeExporters.join(', ')}]`);
  }

  return lines.join('\n');
}

export function CollectorPipelineLab() {
  const [receivers, setReceivers] = useState<ReceiverState>({
    otlp: true,
    prometheus: true,
    hostmetrics: false,
  });

  const [processors, setProcessors] = useState<ProcessorState>({
    memoryLimiter: true,
    piiRedaction: true,
    tailSampling: false,
    batch: true,
  });

  const [exporters, setExporters] = useState<ExporterState>({
    oneuptime: true,
    debug: false,
  });

  const [copied, setCopied] = useState(false);

  const toggleReceiver = (key: keyof ReceiverState) => {
    setReceivers((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.otlp && !next.prometheus && !next.hostmetrics) {
        return prev; // keep at least 1 receiver
      }
      return next;
    });
  };

  const toggleProcessor = (key: keyof ProcessorState) => {
    setProcessors((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleExporter = (key: keyof ExporterState) => {
    setExporters((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.oneuptime && !next.debug) {
        return prev; // keep at least 1 exporter
      }
      return next;
    });
  };

  const handleReset = () => {
    setReceivers({ otlp: true, prometheus: true, hostmetrics: false });
    setProcessors({
      memoryLimiter: true,
      piiRedaction: true,
      tailSampling: false,
      batch: true,
    });
    setExporters({ oneuptime: true, debug: false });
  };

  const yamlConfig = useMemo(
    () => generateCollectorYaml(receivers, processors, exporters),
    [receivers, processors, exporters],
  );

  const handleCopyYaml = async () => {
    try {
      await navigator.clipboard.writeText(yamlConfig);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const activeProcessorPills = [
    processors.memoryLimiter && { id: 'memory_limiter', label: 'memory_limiter', tone: 'sky' },
    processors.piiRedaction && { id: 'attributes/pii', label: 'attributes/pii', tone: 'emerald' },
    processors.tailSampling && { id: 'tail_sampling', label: 'tail_sampling', tone: 'amber' },
    processors.batch && { id: 'batch', label: 'batch', tone: 'violet' },
  ].filter(Boolean) as { id: string; label: string; tone: string }[];

  const particleColors = processors.tailSampling
    ? ['#f43f5e', '#f59e0b', '#10b981']
    : ['#7c3aed', '#0ea5e9', '#ec4899', '#10b981'];

  return (
    <InteractiveLab
      title="Interactive OTel Collector Pipeline Builder"
      subtitle="Toggle Receivers, Processors, and Exporters — watch telemetry stream, see PII get scrubbed in real time, and copy your live YAML."
      badge="Lab 04"
      onReset={handleReset}
    >
      {/* Animated Pipeline Visual Stage */}
      <div className="mb-5 rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/85 p-4">
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
          {/* Column 1: Receivers */}
          <div className="lg:col-span-3 flex flex-col gap-2">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-1">
              1. Receivers (Ingest)
            </div>
            {[
              {
                key: 'otlp' as const,
                name: 'OTLP gRPC / HTTP',
                sub: ':4317 · :4318',
                icon: Radio,
              },
              {
                key: 'prometheus' as const,
                name: 'Prometheus Scrape',
                sub: 'Pull /metrics',
                icon: Flame,
              },
              {
                key: 'hostmetrics' as const,
                name: 'Host Metrics',
                sub: 'CPU · RAM · Disk',
                icon: Cpu,
              },
            ].map((item) => {
              const Icon = item.icon;
              const on = receivers[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleReceiver(item.key)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    on
                      ? 'border-sky-500/70 bg-sky-50/80 dark:bg-sky-950/35 text-slate-900 dark:text-white'
                      : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-900/50 text-slate-500 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        on ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {item.sub}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      on ? 'bg-sky-500 shadow-sm shadow-sky-500/50' : 'bg-zinc-300 dark:bg-slate-700'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Animated Flow Pipe Left */}
          <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center relative">
            <div className="h-0.5 w-full bg-gradient-to-r from-sky-500/50 to-violet-500/60 rounded-full relative overflow-visible">
              {particleColors.map((color, idx) => (
                <motion.span
                  key={`in-${idx}-${processors.batch}`}
                  initial={{ left: '0%', opacity: 0 }}
                  animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                  transition={{
                    duration: 1.5,
                    delay: idx * 0.36,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  style={{ backgroundColor: color }}
                  className="absolute -top-1 h-2.5 w-2.5 rounded-full"
                />
              ))}
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-violet-500 mt-2" />
          </div>

          {/* Column 2: Processors */}
          <div className="lg:col-span-3 flex flex-col gap-2">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 mb-1">
              2. Processors (Transform)
            </div>
            {[
              {
                key: 'memoryLimiter' as const,
                name: 'memory_limiter',
                sub: 'Prevents OOM crashes',
                icon: ShieldAlert,
              },
              {
                key: 'piiRedaction' as const,
                name: 'attributes / PII',
                sub: 'Redacts email & tokens',
                icon: Lock,
              },
              {
                key: 'tailSampling' as const,
                name: 'tail_sampling',
                sub: '100% errors + 10% ok',
                icon: Filter,
              },
              {
                key: 'batch' as const,
                name: 'batch',
                sub: 'Groups 512 spans / RPC',
                icon: Boxes,
              },
            ].map((item) => {
              const Icon = item.icon;
              const on = processors[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleProcessor(item.key)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    on
                      ? 'border-violet-500/70 bg-violet-50/80 dark:bg-violet-950/35 text-slate-900 dark:text-white'
                      : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-900/50 text-slate-500 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        on ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-[11.5px] font-bold truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {item.sub}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold shrink-0 ${
                      on
                        ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300'
                        : 'bg-zinc-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Animated Flow Pipe Right */}
          <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center relative">
            <div className="h-0.5 w-full bg-gradient-to-r from-violet-500/60 to-emerald-500/60 rounded-full relative overflow-visible">
              {(processors.batch ? [0, 1] : [0, 1, 2, 3]).map((idx) => (
                <motion.span
                  key={`out-${idx}-${processors.batch}-${processors.tailSampling}`}
                  initial={{ left: '0%', opacity: 0 }}
                  animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                  transition={{
                    duration: processors.batch ? 2.1 : 1.3,
                    delay: idx * (processors.batch ? 0.95 : 0.34),
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className={`absolute rounded-full bg-emerald-500 ${
                    processors.batch ? '-top-1.5 h-3.5 w-3.5 ring-2 ring-emerald-500/30' : '-top-1 h-2.5 w-2.5'
                  }`}
                />
              ))}
            </div>
            <span className="mt-2 font-mono text-[9px] text-slate-500 dark:text-slate-400">
              {processors.batch ? 'batched' : '1-by-1'}
            </span>
          </div>

          {/* Column 3: Exporters */}
          <div className="lg:col-span-3 flex flex-col gap-2">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
              3. Exporters (Ship)
            </div>
            {[
              {
                key: 'oneuptime' as const,
                name: 'OneUptime OTLP',
                sub: 'otlphttp + gzip',
                icon: Send,
              },
              {
                key: 'debug' as const,
                name: 'Debug Console',
                sub: 'stdout inspector',
                icon: Terminal,
              },
            ].map((item) => {
              const Icon = item.icon;
              const on = exporters[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleExporter(item.key)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    on
                      ? 'border-emerald-500/70 bg-emerald-50/80 dark:bg-emerald-950/35 text-slate-900 dark:text-white'
                      : 'border-zinc-200 dark:border-slate-800 bg-zinc-50/60 dark:bg-slate-900/50 text-slate-500 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        on ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {item.sub}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      on
                        ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                        : 'bg-zinc-300 dark:bg-slate-700'
                    }`}
                  />
                </button>
              );
            })}

            {/* Live Pipeline Health Badges */}
            <div className="mt-auto pt-2 space-y-1.5">
              {!processors.memoryLimiter && (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/35 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>OOM risk: enable memory_limiter</span>
                </div>
              )}
              {!processors.batch && (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/35 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>High RPC chatter: enable batch</span>
                </div>
              )}
              {processors.memoryLimiter && processors.batch && processors.piiRedaction && (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Production-hardened pipeline</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active Execution Order Strip */}
        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-slate-800/90 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-mono text-[10px] font-bold uppercase text-slate-400 mr-1">
            Execution order:
          </span>
          <span className="rounded-md bg-sky-500/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-700 dark:text-sky-300">
            Receivers
          </span>
          {activeProcessorPills.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              <ArrowRight className="h-3 w-3 text-slate-400" />
              <span className="rounded-md bg-violet-500/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-violet-700 dark:text-violet-300">
                {p.label}
              </span>
            </span>
          ))}
          <ArrowRight className="h-3 w-3 text-slate-400" />
          <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
            Exporters
          </span>
        </div>
      </div>

      {/* Before / After Payload Transformation Diff */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Before Collector (Raw App Span)
            </span>
            <span className="rounded bg-rose-500/12 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-rose-600 dark:text-rose-400">
              Contains PII
            </span>
          </div>
          <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200/80 dark:border-slate-800 p-2.5 font-mono text-[11px] space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">service.name</span>
              <span className="text-slate-800 dark:text-slate-200">&quot;checkout-api&quot;</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-rose-600 dark:text-rose-400">user.email</span>
              <span className="text-rose-700 dark:text-rose-300 font-semibold">
                &quot;alice@acme.com&quot;
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-rose-600 dark:text-rose-400">credit_card.number</span>
              <span className="text-rose-700 dark:text-rose-300 font-semibold">
                &quot;4111-1111-4242&quot;
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-rose-600 dark:text-rose-400">authorization</span>
              <span className="text-rose-700 dark:text-rose-300 font-semibold">
                &quot;Bearer sk_live_98fa…&quot;
              </span>
            </div>
            <div className="flex justify-between gap-2 pt-1 border-t border-zinc-200/80 dark:border-slate-800">
              <span className="text-slate-500">network.export</span>
              <span className="text-slate-600 dark:text-slate-400">uncompressed · 1 span/req</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              After Collector (Exported Payload)
            </span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                processors.piiRedaction
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {processors.piiRedaction ? 'PII Scrubbed ✓' : '⚠ Raw PII Leaked'}
            </span>
          </div>
          <div className="rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200/80 dark:border-slate-800 p-2.5 font-mono text-[11px] space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">service.name</span>
              <span className="text-slate-800 dark:text-slate-200">&quot;checkout-api&quot;</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">user.email</span>
              <span
                className={
                  processors.piiRedaction
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'text-rose-600 dark:text-rose-400 font-semibold'
                }
              >
                {processors.piiRedaction ? '"[REDACTED]"' : '"alice@acme.com"'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">credit_card.number</span>
              <span
                className={
                  processors.piiRedaction
                    ? 'text-emerald-600 dark:text-emerald-400 italic'
                    : 'text-rose-600 dark:text-rose-400 font-semibold'
                }
              >
                {processors.piiRedaction ? '(deleted by processor)' : '"4111-1111-4242"'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">authorization</span>
              <span
                className={
                  processors.piiRedaction
                    ? 'text-emerald-600 dark:text-emerald-400 italic'
                    : 'text-rose-600 dark:text-rose-400 font-semibold'
                }
              >
                {processors.piiRedaction ? '(deleted by processor)' : '"Bearer sk_live_98fa…"'}
              </span>
            </div>
            <div className="flex justify-between gap-2 pt-1 border-t border-zinc-200/80 dark:border-slate-800">
              <span className="text-slate-500">network.export</span>
              <span className="text-violet-600 dark:text-violet-400 font-semibold">
                {processors.batch ? 'gzip · 512 spans/batch' : '1 span/req (chatty)'}
                {processors.tailSampling ? ' · tail-sampled' : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Generated otel-collector-config.yaml */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-3.5 w-3.5 text-violet-400" />
            <span className="font-mono text-xs text-slate-200">otel-collector-config.yaml</span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
              Live Generated
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyYaml}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy YAML'}
          </button>
        </div>
        <pre className="max-h-[340px] overflow-auto p-4 font-mono text-[12px] leading-6 text-slate-200">
          <code>{yamlConfig}</code>
        </pre>
      </div>
    </InteractiveLab>
  );
}

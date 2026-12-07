import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  Check,
  Code2,
  Copy,
  FileJson2,
  Sparkles,
  Tag,
  Wand2,
} from 'lucide-react';
import { InteractiveLab } from '../../components/LearningBlocks';

type LangId = 'node' | 'go' | 'python';

interface LangMeta {
  id: LangId;
  label: string;
  filename: string;
  autoCmd: string;
  sdkName: string;
}

const LANGUAGES: Record<LangId, LangMeta> = {
  node: {
    id: 'node',
    label: 'Node.js / TypeScript',
    filename: 'checkout.ts',
    autoCmd: 'NODE_OPTIONS="--require @opentelemetry/auto-instrumentations-node/register" node dist/server.js',
    sdkName: 'opentelemetry',
  },
  go: {
    id: 'go',
    label: 'Go',
    filename: 'checkout.go',
    autoCmd: 'go run ./cmd/checkout  # plus otelhttp.NewHandler() / eBPF OBI zero-code agent',
    sdkName: 'opentelemetry',
  },
  python: {
    id: 'python',
    label: 'Python',
    filename: 'checkout.py',
    autoCmd: 'opentelemetry-instrument --traces_exporter otlp uvicorn app:app',
    sdkName: 'opentelemetry',
  },
};

function buildCodeSnippet(
  lang: LangId,
  autoEnabled: boolean,
  customAttrs: boolean,
  recordException: boolean,
): string {
  if (!autoEnabled && !customAttrs && !recordException) {
    if (lang === 'node') {
      return `// Plain application handler (NO telemetry emitted yet!)
app.post('/v1/checkout', async (req, res) => {
  const receipt = await chargeCard(req.body);
  res.json(receipt);
});`;
    }
    if (lang === 'go') {
      return `// Plain HTTP handler (NO telemetry emitted yet!)
func checkoutHandler(w http.ResponseWriter, r *http.Request) {
    receipt, err := chargeCard(r.Context(), r.Body)
    if err != nil {
        http.Error(w, err.Error(), http.StatusPaymentRequired)
        return
    }
    writeJSON(w, receipt)
}`;
    }
    return `# Plain FastAPI handler (NO telemetry emitted yet!)
@app.post("/v1/checkout")
async def checkout(payload: CheckoutRequest):
    receipt = await charge_card(payload)
    return receipt`;
  }

  if (lang === 'node') {
    const lines: string[] = [];
    if (customAttrs || recordException) {
      lines.push(
        `import { trace${recordException ? ', SpanStatusCode' : ''} } from '@opentelemetry/api';`,
      );
      lines.push(`const tracer = trace.getTracer('checkout-service', '2.4.0');`);
      lines.push('');
    }
    if (autoEnabled) {
      lines.push(`// Zero-code auto-instrumentation wraps Express & pg automatically`);
    }
    lines.push(`app.post('/v1/checkout', async (req, res) => {`);
    if (customAttrs || recordException) {
      lines.push(`  return tracer.startActiveSpan('checkout.charge_order', async (span) => {`);
      if (customAttrs) {
        lines.push(`    // Enrich span with high-value business context`);
        lines.push(`    span.setAttributes({`);
        lines.push(`      'order.id': req.body.orderId,`);
        lines.push(`      'order.value_usd': 149.99,`);
        lines.push(`      'customer.tier': 'enterprise',`);
        lines.push(`    });`);
      }
      if (recordException) {
        lines.push(`    try {`);
        lines.push(`      const receipt = await chargeCard(req.body);`);
        lines.push(`      return res.json(receipt);`);
        lines.push(`    } catch (err) {`);
        lines.push(`      span.recordException(err as Error);`);
        lines.push(`      span.setStatus({`);
        lines.push(`        code: SpanStatusCode.ERROR,`);
        lines.push(`        message: 'Payment declined by upstream issuer',`);
        lines.push(`      });`);
        lines.push(`      return res.status(402).json({ error: 'declined' });`);
        lines.push(`    } finally {`);
        lines.push(`      span.end();`);
        lines.push(`    }`);
      } else {
        lines.push(`    const receipt = await chargeCard(req.body);`);
        lines.push(`    span.end();`);
        lines.push(`    return res.json(receipt);`);
      }
      lines.push(`  });`);
    } else {
      lines.push(`  // Zero manual code required — HTTP + SQL spans emitted automatically!`);
      lines.push(`  const receipt = await chargeCard(req.body);`);
      lines.push(`  return res.json(receipt);`);
    }
    lines.push(`});`);
    return lines.join('\n');
  }

  if (lang === 'go') {
    const lines: string[] = [];
    if (customAttrs || recordException) {
      lines.push(`import (`);
      lines.push(`    "go.opentelemetry.io/otel"`);
      if (customAttrs) lines.push(`    "go.opentelemetry.io/otel/attribute"`);
      if (recordException) lines.push(`    "go.opentelemetry.io/otel/codes"`);
      lines.push(`)`);
      lines.push('');
    }
    if (autoEnabled) {
      lines.push(`// Wrapped with otelhttp.NewHandler(mux, "POST /v1/checkout")`);
    }
    lines.push(`func checkoutHandler(w http.ResponseWriter, r *http.Request) {`);
    if (customAttrs || recordException) {
      lines.push(
        `    ctx, span := otel.Tracer("checkout-service").Start(r.Context(), "checkout.charge_order")`,
      );
      lines.push(`    defer span.End()`);
      if (customAttrs) {
        lines.push(`    span.SetAttributes(`);
        lines.push(`        attribute.String("order.id", "ord_98214"),`);
        lines.push(`        attribute.Float64("order.value_usd", 149.99),`);
        lines.push(`        attribute.String("customer.tier", "enterprise"),`);
        lines.push(`    )`);
      }
      lines.push(`    receipt, err := chargeCard(ctx, r.Body)`);
      if (recordException) {
        lines.push(`    if err != nil {`);
        lines.push(`        span.RecordError(err)`);
        lines.push(`        span.SetStatus(codes.Error, "Payment declined by upstream issuer")`);
        lines.push(`        http.Error(w, "declined", http.StatusPaymentRequired)`);
        lines.push(`        return`);
        lines.push(`    }`);
      }
      lines.push(`    writeJSON(w, receipt)`);
    } else {
      lines.push(`    // otelhttp middleware automatically captures HTTP attributes & duration`);
      lines.push(`    receipt, _ := chargeCard(r.Context(), r.Body)`);
      lines.push(`    writeJSON(w, receipt)`);
    }
    lines.push(`}`);
    return lines.join('\n');
  }

  // Python
  const lines: string[] = [];
  if (customAttrs || recordException) {
    lines.push(
      `from opentelemetry import trace${recordException ? '\nfrom opentelemetry.trace import Status, StatusCode' : ''}`,
    );
    lines.push(`tracer = trace.get_tracer("checkout-service", "2.4.0")`);
    lines.push('');
  }
  if (autoEnabled) {
    lines.push(`# opentelemetry-instrument hooks FastAPI & psycopg2 automatically`);
  }
  lines.push(`@app.post("/v1/checkout")`);
  lines.push(`async def checkout(payload: CheckoutRequest):`);
  if (customAttrs || recordException) {
    lines.push(`    with tracer.start_as_current_span("checkout.charge_order") as span:`);
    if (customAttrs) {
      lines.push(`        span.set_attribute("order.id", payload.order_id)`);
      lines.push(`        span.set_attribute("order.value_usd", 149.99)`);
      lines.push(`        span.set_attribute("customer.tier", "enterprise")`);
    }
    if (recordException) {
      lines.push(`        try:`);
      lines.push(`            return await charge_card(payload)`);
      lines.push(`        except PaymentDeclinedError as err:`);
      lines.push(`            span.record_exception(err)`);
      lines.push(`            span.set_status(Status(StatusCode.ERROR, str(err)))`);
      lines.push(`            raise HTTPException(status_code=402, detail="declined")`);
    } else {
      lines.push(`        return await charge_card(payload)`);
    }
  } else {
    lines.push(`    # Zero manual code — HTTP route, status & SQL spans are auto-captured!`);
    lines.push(`    return await charge_card(payload)`);
  }
  return lines.join('\n');
}

function buildOtlpSpanJson(
  lang: LangId,
  autoEnabled: boolean,
  customAttrs: boolean,
  recordException: boolean,
): Record<string, unknown> | null {
  if (!autoEnabled && !customAttrs && !recordException) {
    return null;
  }

  const attributes: Record<string, string | number> = {};
  if (autoEnabled) {
    attributes['http.request.method'] = 'POST';
    attributes['http.route'] = '/v1/checkout';
    attributes['http.response.status_code'] = recordException ? 402 : 200;
    attributes['server.address'] = 'api.acme.shop';
    attributes['db.system'] = 'postgresql';
  }
  if (customAttrs) {
    attributes['order.id'] = 'ord_98214';
    attributes['order.value_usd'] = 149.99;
    attributes['customer.tier'] = 'enterprise';
  }

  const runtimeName =
    lang === 'node' ? 'nodejs' : lang === 'go' ? 'go' : 'python';

  const payload: Record<string, unknown> = {
    resource: {
      'service.name': 'checkout-service',
      'service.version': '2.4.0',
      'telemetry.sdk.language': runtimeName,
      'deployment.environment.name': 'production',
    },
    name: customAttrs || recordException ? 'checkout.charge_order' : 'POST /v1/checkout',
    kind: autoEnabled && !customAttrs && !recordException ? 'SPAN_KIND_SERVER' : 'SPAN_KIND_INTERNAL',
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    spanId: '3c77d19000000003',
    durationMs: recordException ? 312 : 84,
    attributes,
    status: recordException
      ? {
          code: 'STATUS_CODE_ERROR',
          message: 'Payment declined by upstream issuer',
        }
      : {
          code: 'STATUS_CODE_OK',
        },
  };

  if (recordException) {
    payload.events = [
      {
        name: 'exception',
        attributes: {
          'exception.type': 'PaymentDeclinedError',
          'exception.message': 'Card issuer returned do_not_honor',
          'exception.escaped': true,
        },
      },
    ];
  }

  return payload;
}

export function InstrumentationExplorerLab() {
  const [lang, setLang] = useState<LangId>('node');
  const [autoEnabled, setAutoEnabled] = useState(true);
  const [customAttrs, setCustomAttrs] = useState(true);
  const [recordException, setRecordException] = useState(false);
  const [copiedSide, setCopiedSide] = useState<'code' | 'json' | null>(null);

  const meta = LANGUAGES[lang];
  const codeText = buildCodeSnippet(lang, autoEnabled, customAttrs, recordException);
  const spanPayload = buildOtlpSpanJson(lang, autoEnabled, customAttrs, recordException);
  const jsonText = spanPayload
    ? JSON.stringify(spanPayload, null, 2)
    : '// Enable at least one instrumentation toggle above to emit an OTLP span.';

  const handleCopy = async (side: 'code' | 'json', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSide(side);
      window.setTimeout(() => setCopiedSide(null), 1600);
    } catch {
      // Clipboard ignored
    }
  };

  const handleReset = () => {
    setLang('node');
    setAutoEnabled(true);
    setCustomAttrs(true);
    setRecordException(false);
  };

  return (
    <InteractiveLab
      title="Interactive Instrumentation & Attribute Explorer"
      subtitle="Switch languages and toggle instrumentation layers to compare your application code against the exact OTLP Span JSON emitted."
      badge="Lab 03"
      onReset={handleReset}
    >
      {/* Language Switcher + Feature Toggles */}
      <div className="flex flex-col gap-3 mb-5">
        {/* Language Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Runtime:
          </span>
          {(Object.keys(LANGUAGES) as LangId[]).map((id) => {
            const active = id === lang;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLang(id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-violet-500 bg-violet-600 text-white shadow-sm'
                    : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800'
                }`}
              >
                {LANGUAGES[id].label}
              </button>
            );
          })}
        </div>

        {/* Toggle Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setAutoEnabled((v) => !v)}
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
              autoEnabled
                ? 'border-sky-500/70 bg-sky-50/80 dark:bg-sky-950/35'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 opacity-75'
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                autoEnabled
                  ? 'bg-sky-500 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800 text-slate-400'
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Zero-Code Auto
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    autoEnabled
                      ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {autoEnabled ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Auto-captures HTTP routes, status codes &amp; SQL queries via Semantic Conventions.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCustomAttrs((v) => !v)}
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
              customAttrs
                ? 'border-violet-500/70 bg-violet-50/80 dark:bg-violet-950/35'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 opacity-75'
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                customAttrs
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800 text-slate-400'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Business Attributes
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    customAttrs
                      ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {customAttrs ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Adds <code className="font-mono">order.id</code>, <code className="font-mono">order.value_usd</code> &amp; <code className="font-mono">customer.tier</code>.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRecordException((v) => !v)}
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
              recordException
                ? 'border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/35'
                : 'border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 opacity-75'
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                recordException
                  ? 'bg-rose-600 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800 text-slate-400'
              }`}
            >
              <AlertOctagon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Record Exception
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    recordException
                      ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      : 'bg-zinc-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {recordException ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Calls <code className="font-mono">recordException(err)</code> &amp; sets span status ERROR.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Zero-Code Boot Command Pill when Auto is active */}
      {autoEnabled && (
        <div className="mb-4 rounded-xl border border-sky-200/80 dark:border-sky-800/50 bg-sky-50/70 dark:bg-sky-950/25 px-3.5 py-2.5 flex flex-wrap items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="text-[11px] font-bold text-sky-900 dark:text-sky-200 shrink-0">
            Zero-code launch:
          </span>
          <code className="font-mono text-[11px] text-sky-800 dark:text-sky-300 break-all">
            {meta.autoCmd}
          </code>
        </div>
      )}

      {/* Side-by-side Code & Live Emitted OTLP Span JSON */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Code Panel */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-violet-400" />
              <span className="font-mono text-xs text-slate-300">{meta.filename}</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('code', codeText)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            >
              {copiedSide === 'code' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedSide === 'code' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <motion.pre
            key={`${lang}-${autoEnabled}-${customAttrs}-${recordException}`}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="flex-1 overflow-x-auto p-4 font-mono text-[12px] leading-6 text-slate-200"
          >
            <code>{codeText}</code>
          </motion.pre>
        </div>

        {/* Emitted OTLP Span JSON Panel */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1117] text-slate-100 flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="flex items-center gap-2">
              <FileJson2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-mono text-xs text-slate-300">Emitted OTLP Span JSON</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('json', jsonText)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            >
              {copiedSide === 'json' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedSide === 'json' ? 'Copied' : 'Copy'}
            </button>
          </div>

          {/* Active attribute origin badges */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800/80 bg-slate-950/60 px-3.5 py-2">
            <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
              Resource Metadata
            </span>
            {autoEnabled && (
              <span className="rounded-full bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                + SemConv HTTP/DB
              </span>
            )}
            {customAttrs && (
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 font-mono text-[10px] text-violet-300">
                + Business Context
              </span>
            )}
            {recordException && (
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] text-rose-300">
                + Exception Event &amp; ERROR
              </span>
            )}
          </div>

          <motion.pre
            key={`json-${lang}-${autoEnabled}-${customAttrs}-${recordException}`}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="flex-1 overflow-x-auto p-4 font-mono text-[12px] leading-6 text-emerald-200/95"
          >
            <code>{jsonText}</code>
          </motion.pre>
        </div>
      </div>
    </InteractiveLab>
  );
}

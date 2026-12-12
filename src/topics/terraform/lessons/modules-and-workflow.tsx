import React, { useState } from 'react';
import {
  Cloud,
  Eye,
  FileDiff,
  FileText,
  Folder,
  GitPullRequest,
  ListChecks,
  Rocket,
  Server,
  Shield,
  Split,
  UserRound,
} from 'lucide-react';
import {
  Arrow,
  Brick,
  Chip,
  CodeBlock,
  CodeCard,
  Col,
  Controls,
  Deeper,
  Figure,
  Group,
  InProduction,
  KV,
  Lead,
  Node,
  Note,
  Quiz,
  SceneLabel,
  Segmented,
  Takeaways,
  Term,
} from '../../../learn';
import { ApplyComplete, PlanSummary } from '../figures/shared';

/* ------------------------------------------------------------------ */
/* Figure 1: inside a module                                           */
/* ------------------------------------------------------------------ */

const CALL = `module "web" {
  source        = "./modules/web-service"
  name          = "shop"
  instance_type = "t3.small"
  server_count  = 2
}

output "url" {
  value = module.web.url
}`;

const moduleSteps = [
  <>
    A <b>module</b> is a folder of <code>.tf</code> files. This one, <code>modules/web-service</code>, builds a load
    balancer, servers and a security group.
  </>,
  <>
    Its <b>inputs</b> are <code>variable</code> blocks: the things that differ from one use to the next, like the server
    size and count.
  </>,
  <>
    Inside, <b>resources</b> read the inputs, as in <code>count = var.server_count</code>. Callers never see these
    details.
  </>,
  <>
    Its <b>outputs</b> are what callers get back. Here, <code>url</code>: the load balancer’s address.
  </>,
  <>
    Calling it takes <b>one block</b>: a <code>source</code> and a value for each input. The result comes back as{' '}
    <code>module.web.url</code>.
  </>,
];

const CALL_HL: number[][] = [[2], [3, 4, 5], [], [9], [1, 2, 3, 4, 5, 6, 8, 9, 10]];

function Part({ label, active, children }: { label: string; active: boolean; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl px-3 py-3 transition-colors duration-300 ${active ? 'bg-accent-soft' : ''}`}>
      <div className={`eyebrow mb-2 transition-colors duration-300 ${active ? 'text-accent-ink' : 'text-ink-3'}`}>
        {label}
      </div>
      {children}
    </div>
  );
}

function ModuleBox() {
  return (
    <Figure title="Inside a module" steps={moduleSteps}>
      {(step) => {
        const calling = step === 4;
        const inputs: [string, string, string][] = [
          ['var.name', 'string', '"shop"'],
          ['var.instance_type', 'string', '"t3.small"'],
          ['var.server_count', 'number', '2'],
        ];
        return (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_84px_minmax(0,1fr)] lg:gap-2">
            <div className="min-w-0 self-center">
              <div className="eyebrow mb-2 text-ink-3">The caller</div>
              <CodeCard title="main.tf" lang="hcl" code={CALL} highlight={CALL_HL[step]} />
              <div
                className={`mt-3 transition-opacity duration-300 ${calling ? 'opacity-100' : 'opacity-0'}`}
                aria-hidden={!calling}
              >
                <KV rows={[['module.web.url', 'shop-1234567890.eu-west-1.elb.amazonaws.com']]} highlight={[0]} />
              </div>
            </div>

            <div className="hidden flex-col justify-center gap-12 lg:flex">
              <Arrow
                dir="right"
                label="inputs"
                flow={calling}
                active={step === 1}
                dashed={!calling && step !== 1}
              />
              <Arrow
                dir="left"
                label="outputs"
                flow={calling}
                active={step === 3}
                dashed={!calling && step !== 3}
              />
            </div>
            <Arrow
              dir="down"
              both
              label="inputs in, outputs back"
              flow={calling}
              dashed={!calling}
              length={36}
              className="mx-auto lg:hidden"
            />

            <Group label="modules/web-service" icon={Folder} active={step === 0}>
              <Col gap={1} align="stretch">
                <Part label="Inputs" active={step === 1}>
                  <div className="grid gap-1.5">
                    {inputs.map(([name, type, value]) => (
                      <Brick key={name} label={name} meta={calling ? value : type} size="sm" />
                    ))}
                  </div>
                </Part>
                <Part label="Resources" active={step === 2}>
                  <div className="grid gap-2">
                    <Node icon={Split} label="Load balancer" sub="aws_lb" size="sm" />
                    <Node icon={Server} label="Servers" sub="aws_instance" size="sm" badge={calling ? '×2' : '×n'} />
                    <Node icon={Shield} label="Security group" sub="aws_security_group" size="sm" />
                  </div>
                </Part>
                <Part label="Outputs" active={step === 3}>
                  <Brick label="url" meta="aws_lb.this.dns_name" size="sm" />
                </Part>
              </Col>
            </Group>
          </div>
        );
      }}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: one module, three environments                            */
/* ------------------------------------------------------------------ */

const ENVS = {
  dev: { size: 't3.small', count: 1 },
  staging: { size: 't3.medium', count: 2 },
  prod: { size: 't3.large', count: 4 },
} as const;
type Env = keyof typeof ENVS;

function envCall(env: Env) {
  const e = ENVS[env];
  return `module "web" {
  source        = "../../modules/web-service"
  name          = "shop-${env}"
  instance_type = "${e.size}"
  server_count  = ${e.count}
}`;
}

const ENV_TEXT: Record<Env, React.ReactNode> = {
  dev: (
    <>
      <b>dev</b>: one small server, cheap to leave running.
    </>
  ),
  staging: (
    <>
      <b>staging</b>: like production, only smaller. Changes are tried here first.
    </>
  ),
  prod: (
    <>
      <b>prod</b>: four larger servers, built by the <b>same module</b>, so they are set up exactly like the others.
    </>
  ),
};

function EnvsPlayground() {
  const [env, setEnv] = useState<Env>('dev');
  const e = ENVS[env];
  return (
    <Figure
      title="One module, three environments"
      kind="play"
      onReset={() => setEnv('dev')}
      controls={
        <Controls>
          <Segmented
            label="Environment"
            value={env}
            onChange={setEnv}
            options={[
              { value: 'dev', label: 'dev' },
              { value: 'staging', label: 'staging' },
              { value: 'prod', label: 'prod' },
            ]}
          />
        </Controls>
      }
    >
      <div className="grid items-start gap-7 lg:grid-cols-2">
        <div className="min-w-0">
          <CodeCard title={`envs/${env}/main.tf`} lang="hcl" code={envCall(env)} highlight={[3, 4, 5]} />
          <Brick
            className="mt-3"
            icon={FileText}
            label={`${env}/web/terraform.tfstate`}
            meta={<span className="max-sm:hidden">its own state</span>}
            size="sm"
          />
        </div>
        <Group label={`AWS · ${env}`} icon={Cloud}>
          <Col gap={3} align="stretch">
            <Node icon={Split} label="Load balancer" sub={`shop-${env}`} size="sm" />
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: e.count }).map((_, i) => (
                <Node
                  key={`${env}-${i}`}
                  icon={Server}
                  label={`server ${i + 1}`}
                  sub={e.size}
                  size="sm"
                  status="ok"
                />
              ))}
            </div>
          </Col>
        </Group>
      </div>
      <SceneLabel className="min-h-[3em]">{ENV_TEXT[env]}</SceneLabel>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: from pull request to apply                                */
/* ------------------------------------------------------------------ */

const PR_DIFF = `  module "web" {
    source        = "../../modules/web-service"
    name          = "shop-dev"
-   instance_type = "t3.small"
+   instance_type = "t3.medium"
    server_count  = 1
  }`;

const PR_CHECKS = `$ terraform fmt -check -recursive
$ terraform init -input=false
$ terraform validate
Success! The configuration is valid.`;

const PR_PLAN = `  # module.web.aws_instance.web[0] will be updated in-place
  ~ resource "aws_instance" "web" {
        id            = "i-0a1b2c3d4e5f67890"
      ~ instance_type = "t3.small" -> "t3.medium"
        # (30 unchanged attributes hidden)
    }`;

const STAGES = [
  { icon: GitPullRequest, label: 'Pull request', sub: 'a branch, a diff' },
  { icon: ListChecks, label: 'fmt + validate', sub: 'seconds' },
  { icon: FileDiff, label: 'Plan', sub: 'posted on the PR' },
  { icon: Eye, label: 'Review', sub: 'code and plan' },
  { icon: Rocket, label: 'Apply', sub: 'from CI, after merge' },
];

const prSteps = [
  <>
    You change the code on a branch and open a <b>pull request</b>. Nothing in the cloud changes yet.
  </>,
  <>
    CI runs the cheap checks first: <code>terraform fmt -check</code> and <code>terraform validate</code>. Typos and broken
    references fail in seconds.
  </>,
  <>
    CI runs <code>terraform plan</code> against the real state and <b>posts the plan</b> on the pull request.
  </>,
  <>
    A teammate <b>reviews the code and the plan</b>. An unexpected <code>-/+</code> gets caught here, not in production.
  </>,
  <>
    After approval and merge, CI <b>applies</b>, with the only credentials allowed to change the cloud. The state is locked
    while it runs.
  </>,
];

const CHECKS = [
  { label: 'fmt + validate', meta: 'passed', at: 1 },
  { label: 'terraform plan', meta: '1 to change', at: 2 },
  { label: 'review', meta: 'approved by Bob', at: 3 },
  { label: 'terraform apply', meta: 'applied', at: 4 },
];

function PrCard({ step }: { step: number }) {
  const merged = step === 4;
  return (
    <div className="overflow-hidden rounded-2xl border border-line-2 bg-surface text-left shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold text-ink">Give dev a bigger server</div>
          <div className="truncate font-mono text-[11px] text-ink-3">#142 · bigger-dev-server → main</div>
        </div>
        <Chip tone={merged ? 'accent' : 'ok'} solid>
          {merged ? 'merged' : 'open'}
        </Chip>
      </div>

      <div className="grid gap-1.5 border-b border-line px-4 py-3">
        {CHECKS.map((c) => (
          <Brick
            key={c.label}
            label={c.label}
            meta={step >= c.at ? c.meta : 'waiting'}
            tone={step >= c.at ? 'ok' : 'neutral'}
            size="sm"
            state={step === c.at ? 'active' : step > c.at ? 'normal' : 'ghost'}
          />
        ))}
      </div>

      <div className="min-h-[170px] p-4">
        {step === 0 && <CodeCard title="envs/dev/main.tf" lang="diff" code={PR_DIFF} />}
        {step === 1 && <CodeCard title="CI" lang="text" code={PR_CHECKS} />}
        {step === 2 && (
          <>
            <CodeCard title="terraform plan (comment from CI)" lang="diff" code={PR_PLAN} />
            <PlanSummary add={0} change={1} destroy={0} className="mt-2 px-1" />
          </>
        )}
        {step === 3 && (
          <div className="flex items-start gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ok-soft text-ok">
              <UserRound className="size-4" />
            </span>
            <div className="min-w-0 text-[14px] leading-relaxed text-ink-2">
              <div className="font-semibold text-ink">Bob approved these changes</div>
              “One in-place resize in dev. Nothing replaced, nothing destroyed.”
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="font-mono text-[12px] leading-relaxed">
            <div className="text-ink-3">$ terraform apply -input=false tfplan</div>
            <ApplyComplete added={0} changed={1} destroyed={0} />
          </div>
        )}
      </div>
    </div>
  );
}

function PrPipeline() {
  return (
    <Figure title="From pull request to apply" steps={prSteps}>
      {(step) => (
        <div className="grid items-start gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
          <Col gap={1} align="stretch" className="mx-auto w-full max-w-[260px]">
            {STAGES.map((s, i) => (
              <React.Fragment key={s.label}>
                {i > 0 && <Arrow dir="down" length={16} active={i === step} className="self-center" />}
                <Node
                  icon={s.icon}
                  label={s.label}
                  sub={s.sub}
                  size="sm"
                  active={i === step}
                  dim={i > step}
                  status={i < step ? 'ok' : undefined}
                />
              </React.Fragment>
            ))}
          </Col>
          <div className="min-w-0">
            <PrCard step={step} />
          </div>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* The lesson                                                          */
/* ------------------------------------------------------------------ */

const GIT_SOURCE = `module "web" {
  source = "git::https://github.com/acme/terraform-modules.git//web-service?ref=v1.4.0"

  name          = "shop"
  instance_type = "t3.small"
  server_count  = 2
}`;

const TREE = `modules/
  web-service/
    main.tf          # the resources
    variables.tf     # the inputs
    outputs.tf       # the outputs
envs/
  dev/main.tf        # calls the module with dev values, own backend key
  staging/main.tf
  prod/main.tf`;

const CI = `# On every pull request
terraform fmt -check -recursive
terraform init -input=false
terraform validate
terraform plan -input=false -out=tfplan    # post the output on the PR

# After approval and merge, on main
terraform plan -input=false -out=tfplan
terraform apply -input=false tfplan`;

const VARIABLE = `variable "server_count" {
  type        = number
  description = "How many servers to run behind the load balancer."
  default     = 2

  validation {
    condition     = var.server_count >= 1 && var.server_count <= 20
    error_message = "server_count must be between 1 and 20."
  }
}`;

export default function ModulesAndWorkflow() {
  return (
    <>
      <Lead>
        A module is a folder of Terraform code with inputs and outputs, much like a function. Write a pattern once, call
        it for every environment with different values, and send every change through a pull request, where a person
        reads the plan before anything is applied.
      </Lead>

      <h2>A module is a function for infrastructure</h2>
      <p>
        Every folder of <code>.tf</code> files is already a{' '}
        <Term def="A folder of .tf files used as one unit: variables are its inputs, outputs are its results, and the resources inside are private.">
          module
        </Term>
        . The folder you run <code>terraform</code> in is the <b>root module</b>; a folder it calls with a{' '}
        <code>module</code> block is a <b>child module</b>. Inputs are <code>variable</code> blocks, results are{' '}
        <code>output</code> blocks, and everything in between stays inside.
      </p>

      <ModuleBox />

      <p>
        Because callers only see inputs and outputs, a module can change its insides (say, add an alarm to every server)
        without changing how anyone calls it. <code>terraform init</code> installs the modules your code calls. The
        common sources are a local folder, as above; a Git repository pinned to a tag; and a registry, such as the public
        Terraform Registry, whose modules (for example <code>terraform-aws-modules/vpc/aws</code>) take a{' '}
        <code>version</code> argument.
      </p>

      <CodeBlock title="a module from Git, pinned to a tag" lang="hcl" code={GIT_SOURCE} highlight={[2]} />

      <p>
        Pin a version for anything that doesn’t live in your own repository, so a change upstream can’t surprise your next
        plan.
      </p>

      <h2>One module, three environments</h2>
      <p>
        The usual layout gives each environment its own small root module. It calls the shared modules with its own values
        and keeps its own state, under its own backend key:
      </p>

      <CodeBlock title="the repository" lang="text" code={TREE} />

      <EnvsPlayground />

      <p>
        Because each environment has its own state, a change to the module reaches dev, staging and prod one at a time, as
        each is planned and applied. Roll it out in that order, and production is the last place a mistake can show up,
        not the first.
      </p>

      <Note title="What about terraform workspace?">
        CLI workspaces give one folder several states in the same backend. That is handy for short-lived copies, such as a
        test stack per branch. For long-lived environments they are a thin wall: the same code, the same backend and the
        same credentials, with one wrong <code>terraform workspace select</code> between a dev change and production.
        Separate folders, each with its own state and permissions, are easier to keep apart.
      </Note>

      <h2>Every change goes through a pull request</h2>
      <p>
        Once Terraform manages real infrastructure, nobody should apply from a laptop. The workflow most teams arrive at
        looks like this:
      </p>

      <PrPipeline />

      <CodeBlock title="what the pipeline runs" lang="bash" code={CI} />

      <p>
        You can wire this into any CI system, or use a tool built for it, such as HCP Terraform, Atlantis, Spacelift or
        env0. Some teams apply before merging (Atlantis works that way by default), so the main branch always matches
        reality; others apply after. Either way, a person reads the plan first.
      </p>
      <p>
        The same workflow suits anything that has a provider, and monitoring is a good candidate. OneUptime, for example,
        has a Terraform provider for monitors, on-call and status pages, so alerts are reviewed in the same pull requests
        as the servers they watch.
      </p>

      <InProduction title="Catch drift every night">
        Run <code>terraform plan -detailed-exitcode</code> on a schedule. It exits with 0 when nothing changed, 1 on an
        error and 2 when there are changes, so a nightly job can flag drift before the next pull request trips over it.
      </InProduction>

      <Note title="Terraform and OpenTofu">
        In 2023 HashiCorp moved Terraform to the Business Source License. The community forked the last open-source code
        as OpenTofu, now part of the Linux Foundation. Its <code>tofu</code> command reads the same{' '}
        <code>.tf</code> files and state format. The two have since added some different features (OpenTofu, for example,
        can encrypt state), but nearly everything in this course works in both.
      </Note>

      <Deeper title="Habits of good modules">
        <ul>
          <li>
            <b>One job each.</b> A module for “a web service” or “a network”, not one per resource: wrapping a single
            resource adds a layer and saves nothing.
          </li>
          <li>
            <b>Describe and check the inputs.</b> Give every variable a <code>type</code> and a <code>description</code>,
            and reject bad values early with a <code>validation</code> block.
          </li>
          <li>
            <b>Output only what callers need.</b> Every output is a promise you’ll have to keep.
          </li>
          <li>
            <b>Differences go in variables.</b> If two environments differ by copy-pasted code, they will drift apart.
          </li>
        </ul>
        <CodeBlock title="variables.tf" lang="hcl" code={VARIABLE} />
      </Deeper>

      <Quiz
        question="Dev and prod call the same module from separate folders, each with its own state. You change the module’s code and apply in envs/dev. What happens to prod?"
        options={[
          'It changes too, because the module is shared',
          'Nothing yet: prod changes when someone plans and applies in envs/prod',
          'Its state is locked until you apply there',
          'Terraform refuses to apply dev until prod is updated',
        ]}
        answer={1}
        explain="Each environment is its own root module with its own state. A module change reaches prod only when prod is planned and applied, which is exactly what lets you roll changes out dev first."
      />

      <Takeaways
        items={[
          <>
            A module is a folder with <b>inputs, resources and outputs</b>: write a pattern once and call it with
            different values.
          </>,
          <>
            Give each environment its own <b>root module and state</b>, calling the same modules, and roll changes out
            from dev to prod.
          </>,
          <>
            Change infrastructure through <b>pull requests</b>: fmt and validate, plan in CI, a person reads the plan,
            then apply from one place.
          </>,
        ]}
      />
    </>
  );
}

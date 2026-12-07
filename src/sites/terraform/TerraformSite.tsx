import {
  GitMerge,
  GitPullRequest,
  Play,
  ShieldCheck,
} from 'lucide-react';
import {
  Callout,
  ChapterSection,
  CodeBlock,
  ConceptGrid,
  DeepDive,
  KeyPoints,
  QuickCheck,
} from '../../components/LearningBlocks';
import { SiteLayout } from '../../components/SiteLayout';
import { SITES, type ChapterMeta, type SiteSlug } from '../../data/sites';
import HeroDagVisual from './HeroDagVisual';
import LifecycleLoopsLab from './LifecycleLoopsLab';
import MonitoringAsCodeLab from './MonitoringAsCodeLab';
import StateDriftLab from './StateDriftLab';
import StateLockingLab from './StateLockingLab';
import WorkflowDagLab from './WorkflowDagLab';

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'declarative-workflow',
    number: '01',
    title: 'Declarative IaC & Core Workflow',
    difficulty: 'Beginner',
    readTime: '7 min',
  },
  {
    id: 'hcl-anatomy',
    number: '02',
    title: 'HCL Anatomy: Providers, Resources & Data',
    difficulty: 'Beginner',
    readTime: '6 min',
  },
  {
    id: 'state-and-drift',
    number: '03',
    title: 'The State File & Configuration Drift',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'remote-state-locking',
    number: '04',
    title: 'Remote State & State Locking',
    difficulty: 'Intermediate',
    readTime: '5 min',
  },
  {
    id: 'modules-loops-lifecycle',
    number: '05',
    title: 'Modules, Loops & Lifecycle Rules',
    difficulty: 'Intermediate',
    readTime: '6 min',
  },
  {
    id: 'gitops-monitoring-as-code',
    number: '06',
    title: 'GitOps CI/CD & Monitoring-as-Code',
    difficulty: 'Advanced',
    readTime: '5 min',
  },
];

const GITOPS_STEPS = [
  {
    step: '01',
    title: 'Open Pull Request',
    detail: 'Engineer edits main.tf on a branch with zero production laptop keys.',
    icon: GitPullRequest,
    badge: 'Feature Branch',
  },
  {
    step: '02',
    title: 'CI Posts Plan Diff',
    detail: 'CI runs fmt, validate, and plan, commenting the exact diff on PRs.',
    icon: ShieldCheck,
    badge: 'Automated Plan',
  },
  {
    step: '03',
    title: 'Peer Review & Merge',
    detail: 'Teammates check for surprise -/+ replacements, approve, and merge to main.',
    icon: GitMerge,
    badge: 'Human Gate',
  },
  {
    step: '04',
    title: 'CI Runs Apply',
    detail: 'Merge pipeline locks state, runs apply via OIDC, and updates monitors.',
    icon: Play,
    badge: 'Production Sync',
  },
];

export default function TerraformSite({
  onNavigateSite,
}: {
  onNavigateSite?: (slug: SiteSlug) => void;
}) {
  return (
    <SiteLayout
      site={SITES.terraform}
      chapters={CHAPTERS}
      heroVisual={<HeroDagVisual />}
      onNavigateSite={onNavigateSite}
    >
      {/* ================================================================= */}
      {/* CHAPTER 01: Declarative IaC & The Core Workflow                   */}
      {/* ================================================================= */}
      <ChapterSection
        id="declarative-workflow"
        number="01"
        title="Declarative IaC & The Core Workflow"
        subtitle="Describe your target cloud architecture and let Terraform's dependency graph build it safely."
        difficulty="Beginner"
        readTime="7 min"
      >
        <KeyPoints
          title="Declarative Cloud"
          points={[
            {
              lead: 'Blueprints beat scripts.',
              text: 'Declare your desired end state instead of maintaining brittle click-ops or step-by-step Bash scripts.',
            },
            {
              lead: 'Four core commands.',
              text: 'Every Terraform workflow runs init, plan, apply, and destroy against your live cloud APIs.',
            },
            {
              lead: 'Automatic dependency graph.',
              text: 'Referencing attributes like aws_vpc.main.id builds a DAG that orders dependencies automatically.',
            },
            {
              lead: 'Parallel by default.',
              text: 'Independent branches provision concurrently while teardown automatically reverses topological order.',
            },
          ]}
        />

        <WorkflowDagLab />

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. terraform init',
              badge: 'Setup',
              description:
                'Downloads required provider plugins, configures your state backend, and writes .terraform.lock.hcl.',
            },
            {
              title: '2. terraform plan',
              badge: 'Dry Run',
              description:
                'Refreshes live cloud state and previews exact +, ~, and - changes safely.',
            },
            {
              title: '3. terraform apply',
              badge: 'Execute',
              description:
                'Walks the DAG wave by wave in parallel and saves new cloud IDs.',
            },
            {
              title: '4. terraform destroy',
              badge: 'Teardown',
              description:
                'Walks the DAG in reverse so leaf services vanish before foundational networks.',
            },
          ]}
        />

        <Callout type="analogy" title="Analogy: Architectural Blueprint vs. Shouting Commands">
          Imperative scripts shout 200 rigid steps that break if interrupted midway. Declarative
          Terraform hands a builder the blueprint—building only what is missing and running
          independent trades in parallel.
        </Callout>

        <Callout type="takeaway" title="Why the DAG Matters in Production">
          Implicit references like <code className="font-mono text-xs">vpc_id = aws_vpc.main.id</code>{' '}
          eliminate manual ordering guesswork. You get guaranteed dependency safety plus up to 10
          concurrent API calls by default.
        </Callout>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: HCL Anatomy                                           */}
      {/* ================================================================= */}
      <ChapterSection
        id="hcl-anatomy"
        number="02"
        title="HCL Anatomy: Providers, Resources, Data, Variables & Outputs"
        subtitle="Master six HCL building blocks and you can read any Terraform repository in minutes."
        difficulty="Beginner"
        readTime="6 min"
      >
        <KeyPoints
          title="Six Core Blocks"
          points={[
            {
              lead: 'One unified directory.',
              text: 'Terraform merges every .tf file in a folder automatically; splitting files just helps humans.',
            },
            {
              lead: 'Providers wrap APIs.',
              text: 'Plugins connect Terraform to AWS, Cloudflare, Kubernetes, or OneUptime with pinned versions.',
            },
            {
              lead: 'Resources vs. data.',
              text: 'resource blocks create and own objects; data blocks query existing objects read-only.',
            },
            {
              lead: 'Variables, locals, outputs.',
              text: 'Accept typed inputs, compute reusable locals, and export endpoints or IPs after apply.',
            },
          ]}
        />

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'provider',
              badge: 'Plugin',
              description:
                'Connects Terraform to cloud or SaaS APIs with region and auth settings.',
            },
            {
              title: 'resource',
              badge: 'Managed',
              description:
                'Infrastructure Terraform owns end-to-end—creating, updating, and destroying as code changes.',
            },
            {
              title: 'data',
              badge: 'Read-Only',
              description:
                'Queries existing cloud objects like AMIs or shared VPCs without managing them.',
            },
            {
              title: 'variable',
              badge: 'Input',
              description:
                'Typed inputs with defaults, validation, and sensitive flags for multi-environment reuse.',
            },
            {
              title: 'locals',
              badge: 'Computed',
              description:
                'Internal reusable expressions like naming prefixes or shared tags without copy-paste clutter.',
            },
            {
              title: 'output',
              badge: 'Return Value',
              description:
                'Exports created values like IPs or URLs for humans, CI, or modules.',
            },
          ]}
        />

        <CodeBlock
          tabs={[
            {
              label: 'providers.tf',
              language: 'hcl',
              code: `terraform {
  required_version = ">= 1.9.0"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.68" }
  }
}
provider "aws" {
  region = var.aws_region
}`,
            },
            {
              label: 'variables.tf',
              language: 'hcl',
              code: `variable "aws_region" { type = string; default = "us-east-1" }
variable "environment" {
  type = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Must be dev, staging, or prod."
  }
}
variable "db_password" { type = string; sensitive = true }`,
            },
            {
              label: 'data.tf',
              language: 'hcl',
              code: `# Read-only lookups: Terraform never modifies or deletes data sources
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical
  filter { name = "name"; values = ["ubuntu-noble-24.04-amd64-server-*"] }
}
data "aws_vpc" "shared" { tags = { Name = "corp-shared-vpc" } }`,
            },
            {
              label: 'locals.tf',
              language: 'hcl',
              code: `locals {
  name_prefix = "acme-\${var.environment}"
  common_tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}`,
            },
            {
              label: 'main.tf',
              language: 'hcl',
              code: `# Managed resource: Terraform creates, updates, and owns this server
resource "aws_instance" "api" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = var.environment == "prod" ? "t4g.large" : "t4g.small"
  tags          = merge(local.common_tags, { Name = "\${local.name_prefix}-api" })
}`,
            },
            {
              label: 'outputs.tf',
              language: 'hcl',
              code: `output "api_private_ip" {
  value = aws_instance.api.private_ip
}
output "ami_used" {
  value = data.aws_ami.ubuntu.id
}`,
            },
          ]}
        />

        <DeepDive title="Under the Hood: Provider gRPC Plugins & OpenTofu">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Pure graph engine:</strong> Terraform Core knows zero cloud APIs—
              <code className="font-mono text-xs">terraform init</code> downloads provider binaries
              into <code className="font-mono text-xs">.terraform/providers/</code>.
            </li>
            <li>
              <strong>Local gRPC protocol:</strong> During{' '}
              <code className="font-mono text-xs">plan</code> and{' '}
              <code className="font-mono text-xs">apply</code>, Core calls each provider process
              via typed CRUD RPCs that translate into cloud REST calls.
            </li>
            <li>
              <strong>OpenTofu drop-in:</strong> Linux Foundation&apos;s open-source fork shares
              identical HCL syntax and provider protocols, plus adds native client-side state
              encryption.
            </li>
          </ul>
        </DeepDive>

        <QuickCheck
          question="Your team wants to deploy a new EC2 server inside an existing company VPC managed by the networking team. You must NOT modify or accidentally delete that VPC. Which HCL block should you use to fetch its VPC ID?"
          options={[
            'resource "aws_vpc" "shared" { ... }',
            'data "aws_vpc" "shared" { ... }',
            'provider "aws_vpc" "shared" { ... }',
            'output "aws_vpc" "shared" { ... }',
          ]}
          correctIndex={1}
          explanation="A data block performs a read-only lookup against the cloud API so your resources can reference data.aws_vpc.shared.id without taking ownership or modifying that VPC."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: The State File & Configuration Drift                  */}
      {/* ================================================================= */}
      <ChapterSection
        id="state-and-drift"
        number="03"
        title="The State File & Configuration Drift"
        subtitle="State maps HCL blocks to real cloud IDs—and detects midnight console edits immediately."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="State & Drift"
          points={[
            {
              lead: 'State maps reality.',
              text: 'terraform.tfstate links each HCL resource address to its real cloud ID and metadata.',
            },
            {
              lead: 'Secrets sit plaintext.',
              text: 'Even sensitive = true values land unencrypted inside state—never commit .tfstate to Git.',
            },
            {
              lead: 'Drift breaks parity.',
              text: 'Manual console clicks or scripts make live infrastructure diverge from your Git repository.',
            },
            {
              lead: 'Plan reconciles differences.',
              text: 'Every plan refreshes cloud APIs to decide between in-place (~) updates or (-/+) replacements.',
            },
          ]}
        />

        <StateDriftLab />

        <Callout type="warning" title="NEVER Commit terraform.tfstate to Git">
          Variables marked <code className="font-mono text-xs">sensitive = true</code> are hidden in
          terminal logs but still stored in plaintext inside state. Add{' '}
          <code className="font-mono text-xs">*.tfstate*</code> to{' '}
          <code className="font-mono text-xs">.gitignore</code> and use an encrypted remote backend.
        </Callout>

        <DeepDive title="Adopting Existing Cloud Resources with import {} Blocks">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Zero-downtime adoption:</strong> Bring pre-existing manual resources under
              Terraform management without tearing them down.
            </li>
            <li>
              <strong>Declarative PR reviews:</strong> Terraform 1.5+{' '}
              <code className="font-mono text-xs">{'import {}'}</code> blocks run during normal{' '}
              <code className="font-mono text-xs">plan</code>/
              <code className="font-mono text-xs">apply</code> and can generate HCL via{' '}
              <code className="font-mono text-xs">-generate-config-out</code>.
            </li>
          </ul>
          <CodeBlock
            filename="imports.tf"
            language="hcl"
            code={`import {
  to = aws_s3_bucket.legacy_uploads
  id = "acme-legacy-uploads-2021"
}
resource "aws_s3_bucket" "legacy_uploads" {
  bucket = "acme-legacy-uploads-2021"
}`}
          />
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Remote State & State Locking (Team Safety)            */}
      {/* ================================================================= */}
      <ChapterSection
        id="remote-state-locking"
        number="04"
        title="Remote State & State Locking (Team Safety)"
        subtitle="Encrypted remote backends and atomic write locks keep teammates from corrupting shared state."
        difficulty="Intermediate"
        readTime="5 min"
      >
        <KeyPoints
          title="Team State Safety"
          points={[
            {
              lead: 'Local state races.',
              text: 'Two engineers applying from laptops overwrite each other and silently orphan cloud resources.',
            },
            {
              lead: 'Backends centralize truth.',
              text: 'Store state in S3, GCS, Azure Blob, or HCP with encryption and version history.',
            },
            {
              lead: 'Atomic locks block collisions.',
              text: 'Active applies hold a lock ID so concurrent runs abort cleanly instead of corrupting state.',
            },
            {
              lead: 'Modern S3 lockfiles.',
              text: 'Terraform 1.10+ supports native S3 locking via use_lockfile = true without extra DynamoDB tables.',
            },
          ]}
        />

        <StateLockingLab />

        <Callout type="analogy" title="Analogy: Checking Out a Shared Blueprint">
          State locking works like a talking stick or database row lock. While Alice applies,
          Bob&apos;s concurrent run aborts immediately until Alice writes the new serial and
          releases the lock.
        </Callout>

        <CodeBlock
          tabs={[
            {
              label: 'backend-s3.tf (Modern)',
              language: 'hcl',
              code: `terraform {
  backend "s3" {
    bucket       = "acme-prod-terraform-state"
    key          = "network/prod/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true # Encryption at rest
    use_lockfile = true # Native S3 locking (TF 1.10+)
  }
}`,
            },
            {
              label: 'backend-s3-dynamodb.tf',
              language: 'hcl',
              code: `terraform {
  backend "s3" {
    bucket         = "acme-prod-terraform-state"
    key            = "network/prod/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "acme-terraform-locks"
  }
}`,
            },
            {
              label: 'backend-gcs.tf',
              language: 'hcl',
              code: `terraform {
  backend "gcs" {
    bucket = "acme-prod-terraform-state"
    prefix = "network/prod"
    # Native object-generation locking built in
  }
}`,
            },
          ]}
        />

        <QuickCheck
          question="Why is storing terraform.tfstate inside your Git repository an anti-pattern, even in a private repo?"
          options={[
            'Terraform refuses to read .tfstate files if a .git directory is present',
            'State files contain plaintext sensitive attributes (passwords, tokens, private keys) and Git provides zero atomic state locking for concurrent applies',
            'Git cannot store JSON files larger than 10 KB',
            'State files are automatically regenerated from scratch on every terraform init',
          ]}
          correctIndex={1}
          explanation="State files store full attributes in plaintext (even variables marked sensitive = true), leak secrets into Git history, and lack distributed locking—allowing concurrent applies to corrupt state."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Modules, Loops & Lifecycle Rules                      */}
      {/* ================================================================= */}
      <ChapterSection
        id="modules-loops-lifecycle"
        number="05"
        title="Modules, Loops (for_each vs count) & Lifecycle Rules"
        subtitle="Scale safely with version-pinned modules, stable for_each keys, and zero-downtime lifecycle guards."
        difficulty="Intermediate"
        readTime="6 min"
      >
        <KeyPoints
          title="Production Patterns"
          points={[
            {
              lead: 'Modules eliminate copy-paste.',
              text: 'Wrap reusable folders of .tf files behind typed variables, outputs, and pinned versions.',
            },
            {
              lead: 'Prefer for_each keys.',
              text: 'count tracks resources by numeric index, so deleting middle items destroys shifted production servers.',
            },
            {
              lead: 'Guard stateful resources.',
              text: 'Use create_before_destroy for zero-downtime swaps and prevent_destroy on critical production databases.',
            },
            {
              lead: 'Refactor without downtime.',
              text: 'Declarative moved {} blocks rename state addresses cleanly without making any cloud API calls.',
            },
          ]}
        />

        <LifecycleLoopsLab />

        <CodeBlock
          filename="environments/prod/main.tf"
          language="hcl"
          code={`module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.13.0" # Always pin module versions in prod

  name               = "acme-prod-vpc"
  cidr               = "10.0.0.0/16"
  azs                = ["us-east-1a", "us-east-1b", "us-east-1c"]
  enable_nat_gateway = true
}`}
        />

        <DeepDive title="Zero-Downtime Refactoring with moved {} Blocks">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Avoid accidental rebuilds:</strong> Renaming a resource in HCL normally tells
              Terraform to destroy the old resource and create a blank one.
            </li>
            <li>
              <strong>In-place state rename:</strong> Add a{' '}
              <code className="font-mono text-xs">{'moved {}'}</code> block so Terraform updates
              only <code className="font-mono text-xs">terraform.tfstate</code> with zero live cloud
              downtime.
            </li>
          </ul>
          <CodeBlock
            filename="refactoring.tf"
            language="hcl"
            code={`moved {
  from = aws_db_instance.db
  to   = module.database.aws_db_instance.primary
}
moved {
  from = aws_instance.env[2]
  to   = aws_instance.env["prod"]
}`}
          />
        </DeepDive>

        <QuickCheck
          question='You created 3 servers using count = length(["dev", "staging", "prod"]). Later, you delete "staging" from the list so it becomes ["dev", "prod"]. What will Terraform plan to do?'
          options={[
            'Delete only "staging" and leave "dev" and "prod" untouched',
            'Leave "dev" [0] alone, force-replace index [1] ("staging" → "prod"), and DESTROY index [2] (your live "prod" server!)',
            'Automatically convert count into for_each to protect "prod"',
            'Pause and prompt you to pick which server to keep',
          ]}
          correctIndex={1}
          explanation='Because count tracks resources by numeric array index ([0], [1], [2]), removing [1] shifts "prod" into [1]—destroying your live prod server at [2]. Always use for_each for named collections.'
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: GitOps CI/CD & Monitoring-as-Code                     */}
      {/* ================================================================= */}
      <ChapterSection
        id="gitops-monitoring-as-code"
        number="06"
        title="GitOps CI/CD & Monitoring-as-Code"
        subtitle="Automate plan diffs in Pull Requests and provision uptime monitors right alongside every server."
        difficulty="Advanced"
        readTime="5 min"
      >
        <KeyPoints
          title="GitOps & Observability"
          points={[
            {
              lead: 'Ban laptop applies.',
              text: 'Treat main as production truth so every infrastructure change passes automated peer review.',
            },
            {
              lead: 'Short-lived OIDC auth.',
              text: 'CI runners assume temporary cloud roles via OIDC instead of storing static admin keys.',
            },
            {
              lead: 'Review diffs on PRs.',
              text: 'Post terraform plan output onto Pull Requests to catch surprise replacements before merging.',
            },
            {
              lead: 'Ship monitors day one.',
              text: 'Wire OneUptime monitors, status pages, and on-call alerts into the exact same DAG.',
            },
          ]}
        />

        <MonitoringAsCodeLab />

        {/* Visual 4-Step GitOps PR Flow */}
        <div className="my-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {GITOPS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-zinc-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/12 text-purple-600 dark:text-purple-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-mono text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {item.badge}
                  </span>
                </div>
                <div className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 mb-0.5">
                  STAGE {item.step}
                </div>
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1.5">
                  {item.title}
                </h4>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>

        <CodeBlock
          filename=".github/workflows/terraform.yml"
          language="yaml"
          code={`name: Terraform GitOps
on: { pull_request: { branches: [main] }, push: { branches: [main] } }
permissions: { id-token: write, pull-requests: write } # OIDC + PR diff
jobs:
  terraform:
    runs-on: ubuntu-latest
    steps:
      - run: terraform fmt -check && terraform init -input=false
      - run: "[ $GITHUB_EVENT_NAME = push ] && terraform apply -auto-approve || terraform plan"`}
        />

        <Callout type="takeaway" title="You've Unpacked Production Terraform">
          Write declarative HCL, store state in locked remote backends, and default to{' '}
          <code className="font-mono text-xs">for_each</code> with lifecycle guards. Ship GitOps
          Pull Request plans and Monitoring-as-Code together so every service launches observable.
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}

import {
  CheckCircle2,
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
    detail: 'Engineer edits main.tf on a feature branch. Zero production cloud access on laptops.',
    icon: GitPullRequest,
    badge: 'Feature Branch',
  },
  {
    step: '02',
    title: 'CI Posts Plan Diff',
    detail: 'GitHub Actions runs fmt, validate & terraform plan, commenting the exact + / ~ / - diff on the PR.',
    icon: ShieldCheck,
    badge: 'Automated Plan',
  },
  {
    step: '03',
    title: 'Peer Review & Merge',
    detail: 'Teammates inspect for accidental -/+ replacements, approve the diff, and merge into main.',
    icon: GitMerge,
    badge: 'Human Gate',
  },
  {
    step: '04',
    title: 'CI Runs Apply',
    detail: 'Merge pipeline acquires the remote state lock, applies the saved plan via OIDC, and updates monitors.',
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
        subtitle="Describe the finished cloud architecture you want — let Terraform figure out the exact dependency order, parallel execution waves, and safe teardown."
        difficulty="Beginner"
        readTime="7 min read"
      >
        <p>
          Before Infrastructure as Code (IaC), spinning up a production environment meant clicking
          through dozens of AWS, GCP, or Cloudflare screens — or maintaining brittle Bash scripts
          full of sequential CLI calls. If step 143 out of 200 failed, re-running the script crashed
          because steps 1–142 already existed.
        </p>

        <p>
          <strong>Terraform</strong> flips the model from <em>imperative</em> (&ldquo;run these
          exact commands step-by-step&rdquo;) to <strong>declarative</strong> (&ldquo;here is the
          final architecture I want — figure out the difference between reality and my code, and
          reconcile it&rdquo;).
        </p>

        <Callout type="analogy" title="Plain-English Analogy: Architectural Blueprint vs Shouting Instructions">
          Imagine building a house. The <strong>imperative</strong> approach is standing on site
          shouting 200 sequential commands: <em>&ldquo;Dig trench! Pour concrete! Hammer nail #1!
          Wire outlet #4!&rdquo;</em> — if it rains halfway through, you can&apos;t simply restart
          from command #1 without pouring concrete over an existing wall. The{' '}
          <strong>declarative</strong> Terraform approach is handing a master builder an{' '}
          <strong>architectural blueprint</strong> of the finished house. The builder inspects what
          is already standing, builds only what is missing, fixes what is crooked, and knows
          automatically that plumbers and electricians can work in parallel once the framing is up.
        </Callout>

        <p>
          Every Terraform project follows a simple four-command lifecycle. Under the hood, Terraform
          parses references between your resources (like a subnet referencing{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[13px]">
            aws_vpc.main.id
          </code>
          ) to assemble a <strong>Directed Acyclic Graph (DAG)</strong>. Independent branches run in
          parallel to save minutes, while dependent resources wait for their parents.
        </p>

        <ConceptGrid
          cols={2}
          items={[
            {
              title: '1. terraform init',
              badge: 'Setup',
              description:
                'Downloads the provider plugins (AWS, GCP, Kubernetes, OneUptime) required by your files, initializes your state backend, and pins exact plugin hashes in .terraform.lock.hcl.',
            },
            {
              title: '2. terraform plan',
              badge: 'Dry Run',
              description:
                'Reads live cloud resources, builds the dependency DAG, and prints a color-coded preview (+ create, ~ update, - destroy) without changing a single thing in production.',
            },
            {
              title: '3. terraform apply',
              badge: 'Execute',
              description:
                'Walks the DAG wave by wave — provisioning independent resources concurrently — calls each provider API, and records the newly created cloud IDs into state.',
            },
            {
              title: '4. terraform destroy',
              badge: 'Teardown',
              description:
                'Walks the exact same DAG in reverse topological order so leaf resources (monitors, clusters, databases) are removed cleanly before foundational networks (subnets, VPCs).',
            },
          ]}
        />

        <WorkflowDagLab />

        <Callout type="takeaway" title="Why the DAG Matters in Real Production">
          You almost never need to manually specify creation order in Terraform. Whenever Resource B
          reads an attribute of Resource A (such as{' '}
          <code className="font-mono text-xs">vpc_id = aws_vpc.main.id</code>), Terraform draws an
          implicit dependency edge automatically. That gives you both{' '}
          <strong>guaranteed ordering</strong> and <strong>automatic parallelism</strong> (up to 10
          concurrent API operations by default via <code className="font-mono text-xs">-parallelism=10</code>).
        </Callout>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 02: HCL Anatomy                                           */}
      {/* ================================================================= */}
      <ChapterSection
        id="hcl-anatomy"
        number="02"
        title="HCL Anatomy: Providers, Resources, Data, Variables & Outputs"
        subtitle="HashiCorp Configuration Language (HCL) has only six core building blocks. Once you recognize them, you can read any Terraform repository in minutes."
        difficulty="Beginner"
        readTime="6 min read"
      >
        <p>
          Terraform files end in{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[13px]">
            .tf
          </code>
          . Terraform automatically loads <em>all</em>{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[13px]">
            .tf
          </code>{' '}
          files inside your current directory as one unified configuration — splitting code into{' '}
          <code className="font-mono text-[13px]">providers.tf</code>,{' '}
          <code className="font-mono text-[13px]">variables.tf</code>,{' '}
          <code className="font-mono text-[13px]">main.tf</code>, and{' '}
          <code className="font-mono text-[13px]">outputs.tf</code> is purely for human clarity.
        </p>

        <ConceptGrid
          cols={3}
          items={[
            {
              title: 'provider',
              badge: 'Plugin',
              description:
                'Connects Terraform to a cloud or SaaS API (AWS, Cloudflare, GitHub, OneUptime) with region and auth settings.',
            },
            {
              title: 'resource',
              badge: 'Managed',
              description:
                'Infrastructure Terraform owns end-to-end: Terraform will create, update, and destroy it when your code changes.',
            },
            {
              title: 'data',
              badge: 'Read-Only',
              description:
                'Queries an existing cloud object (like the latest Ubuntu AMI or a shared VPC) without managing or deleting it.',
            },
            {
              title: 'variable',
              badge: 'Input',
              description:
                'Parameterized inputs with types, defaults, validation rules, and sensitive = true flags so one template fits dev & prod.',
            },
            {
              title: 'locals',
              badge: 'Computed',
              description:
                'Internal reusable expressions (like naming prefixes or merged tags) that eliminate copy-paste clutter across files.',
            },
            {
              title: 'output',
              badge: 'Return Value',
              description:
                'Exports values after apply — such as a load balancer DNS name or status page URL — for humans, CI pipelines, or other modules.',
            },
          ]}
        />

        <p>
          Click through the tabs below to see how all six blocks work together in a clean,
          idiomatic Terraform stack:
        </p>

        <CodeBlock
          tabs={[
            {
              label: 'providers.tf',
              language: 'hcl',
              code: `terraform {
  required_version = ">= 1.9.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.68" # Allow safe 5.x minor updates, block breaking 6.0
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.common_tags
  }
}`,
            },
            {
              label: 'variables.tf',
              language: 'hcl',
              code: `variable "aws_region" {
  type        = string
  description = "AWS region where resources will be deployed"
  default     = "us-east-1"
}

variable "environment" {
  type        = string
  description = "Deployment environment (dev, staging, prod)"

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be dev, staging, or prod."
  }
}

variable "db_password" {
  type      = string
  sensitive = true # Redacts value from CLI plan/apply logs!
}`,
            },
            {
              label: 'data.tf',
              language: 'hcl',
              code: `# Read-only lookup: finds the newest official Ubuntu 24.04 AMI
# Terraform NEVER creates or deletes data sources!
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

# Read-only lookup of a pre-existing corporate VPC managed by another team
data "aws_vpc" "shared" {
  tags = { Name = "corp-shared-vpc" }
}`,
            },
            {
              label: 'locals.tf',
              language: 'hcl',
              code: `locals {
  name_prefix = "acme-\${var.environment}"

  common_tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
    Repository  = "github.com/acme/infra"
  }
}`,
            },
            {
              label: 'main.tf',
              language: 'hcl',
              code: `# Managed resource: Terraform creates, updates, and owns this server
resource "aws_instance" "api" {
  ami           = data.aws_ami.ubuntu.id      # Uses read-only data lookup
  instance_type = var.environment == "prod" ? "t4g.large" : "t4g.small"

  tags = {
    Name = "\${local.name_prefix}-api"
  }
}`,
            },
            {
              label: 'outputs.tf',
              language: 'hcl',
              code: `output "api_private_ip" {
  description = "Private IPv4 address assigned by AWS"
  value       = aws_instance.api.private_ip
}

output "ami_used" {
  description = "Resolved Ubuntu AMI ID from the data block"
  value       = data.aws_ami.ubuntu.id
}`,
            },
          ]}
        />

        <DeepDive title="Under the Hood: Provider Plugin gRPC Architecture & OpenTofu">
          <p>
            Terraform Core itself knows <strong>nothing</strong> about AWS EC2 instances, Kubernetes
            pods, or OneUptime monitors. Instead, Terraform Core is a pure graph-walking and state
            engine written in Go. When you run <code className="font-mono text-xs">terraform init</code>,
            it downloads standalone provider binaries (like{' '}
            <code className="font-mono text-xs">terraform-provider-aws</code>) into{' '}
            <code className="font-mono text-xs">.terraform/providers/</code>.
          </p>
          <p>
            During <code className="font-mono text-xs">plan</code> and{' '}
            <code className="font-mono text-xs">apply</code>, Terraform launches each provider binary
            as a local child process and communicates over a strongly typed{' '}
            <strong>local gRPC protocol (Terraform Plugin Protocol v5/v6)</strong>: sending CRUD
            requests (<code className="font-mono text-xs">PlanResourceChange</code>,{' '}
            <code className="font-mono text-xs">ApplyResourceChange</code>,{' '}
            <code className="font-mono text-xs">ReadResource</code>) while the provider translates
            them into cloud REST/SDK calls.
          </p>
          <p>
            <strong>What about OpenTofu?</strong> After HashiCorp changed Terraform&apos;s license
            from MPL 2.0 to the Business Source License (BSL) in 2023, the community launched{' '}
            <strong>OpenTofu</strong> under the Linux Foundation as a permanently open-source
            drop-in fork. Because OpenTofu speaks the exact same HCL syntax and provider gRPC
            protocol, every concept, lab, and HCL file in this guide works identically with both{' '}
            <code className="font-mono text-xs">terraform</code> and{' '}
            <code className="font-mono text-xs">tofu</code> — and OpenTofu even adds built-in
            client-side state encryption!
          </p>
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
          explanation='A data block performs a read-only lookup against the cloud API. Terraform fetches the VPC ID so your resources can reference data.aws_vpc.shared.id, without ever taking ownership or trying to modify/destroy that VPC.'
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 03: The State File & Configuration Drift                  */}
      {/* ================================================================= */}
      <ChapterSection
        id="state-and-drift"
        number="03"
        title="The State File & Configuration Drift"
        subtitle="How Terraform remembers which real cloud ID belongs to which block of HCL — and what happens when someone edits production manually in the AWS Console."
        difficulty="Intermediate"
        readTime="6 min read"
      >
        <p>
          Suppose your <code className="font-mono text-[13px]">main.tf</code> declares{' '}
          <code className="font-mono text-[13px]">resource &quot;aws_vpc&quot; &quot;main&quot;</code>.
          AWS has no idea what <code className="font-mono text-[13px]">aws_vpc.main</code> means —
          AWS only knows random IDs like{' '}
          <code className="font-mono text-[13px]">vpc-0a91f3c2d81e</code>.
        </p>

        <p>
          That is why Terraform maintains{' '}
          <code className="rounded bg-zinc-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[13px]">
            terraform.tfstate
          </code>
          : a JSON mapping file linking every HCL address in your codebase to its real cloud
          resource ID, metadata, dependency links, and last known attribute snapshot.
        </p>

        <Callout type="warning" title="NEVER Commit terraform.tfstate to Git!">
          Even when you mark a variable as <code className="font-mono text-xs">sensitive = true</code>,
          Terraform only hides it from terminal output — it still writes the{' '}
          <strong>plaintext value directly inside terraform.tfstate</strong>! Database passwords,
          TLS private keys, and API tokens end up in plain JSON. Always add{' '}
          <code className="font-mono text-xs">*.tfstate*</code> to{' '}
          <code className="font-mono text-xs">.gitignore</code> and store state in an encrypted
          remote backend (Chapter 04).
        </Callout>

        <p>
          <strong>Configuration Drift</strong> happens whenever live cloud infrastructure changes
          outside of Terraform — usually via an emergency midnight Console edit (&ldquo;ClickOps&rdquo;),
          a one-off AWS CLI script, or an autoscaler. Every time you run{' '}
          <code className="font-mono text-[13px]">terraform plan</code>, Terraform performs a{' '}
          <strong>Refresh</strong> against the live cloud APIs first, compares all three worlds
          (HCL Desired vs State Snapshot vs Real Cloud), and computes whether each attribute can be
          updated in-place (<code className="font-mono text-[13px] text-amber-600 dark:text-amber-400">~</code>)
          or forces a full destroy-and-replace (<code className="font-mono text-[13px] text-rose-600 dark:text-rose-400">-/+</code>).
        </p>

        <StateDriftLab />

        <DeepDive title="Adopting Existing Cloud Resources: terraform import & import {} Blocks">
          <p>
            What if your company already has 50 manually created AWS resources from before Terraform
            was adopted? You don&apos;t have to tear them down and recreate them! You can bring
            existing resources under Terraform management using{' '}
            <strong>declarative <code className="font-mono text-xs">import {}</code> blocks</strong>{' '}
            (introduced in Terraform 1.5, replacing the older imperative{' '}
            <code className="font-mono text-xs">terraform import</code> CLI command).
          </p>
          <CodeBlock
            filename="imports.tf"
            language="hcl"
            code={`# Declarative import: reviewable in Pull Requests & runs during plan/apply!
import {
  to = aws_s3_bucket.legacy_uploads
  id = "acme-legacy-uploads-2021"
}

# Tip: Run "terraform plan -generate-config-out=generated.tf"
# and Terraform will even write the matching resource HCL for you!
resource "aws_s3_bucket" "legacy_uploads" {
  bucket = "acme-legacy-uploads-2021"
}`}
          />
          <p>
            Once <code className="font-mono text-xs">terraform apply</code> completes, the resource
            is cleanly recorded in <code className="font-mono text-xs">terraform.tfstate</code> with
            zero downtime, and you can delete the temporary{' '}
            <code className="font-mono text-xs">import {}</code> block in your next PR.
          </p>
        </DeepDive>
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 04: Remote State & State Locking (Team Safety)            */}
      {/* ================================================================= */}
      <ChapterSection
        id="remote-state-locking"
        number="04"
        title="Remote State & State Locking (Team Safety)"
        subtitle="Local state breaks the moment a second teammate joins. Remote backends give your team encryption at rest, versioning, and atomic write locks."
        difficulty="Intermediate"
        readTime="5 min read"
      >
        <p>
          Keeping <code className="font-mono text-[13px]">terraform.tfstate</code> on your laptop
          works for a solo weekend experiment, but fails catastrophically on a team. If Alice and
          Bob both hold copies of the state file — or both run{' '}
          <code className="font-mono text-[13px]">terraform apply</code> against an unlocked shared
          file at the same second — their writes race and silently erase each other&apos;s newly
          created cloud resources from state!
        </p>

        <Callout type="analogy" title="Plain-English Analogy: Checking Out a Shared Blueprint">
          Remote state locking works like a <strong>talking stick</strong> or a database row lock.
          When Alice starts an <code className="font-mono text-xs">apply</code>, the remote
          backend creates an atomic lock object recording <em>who</em> holds the lock,{' '}
          <em>when</em> it started, and a unique <em>Lock ID</em>. If Bob tries to apply 300ms
          later, Terraform immediately aborts with an error instead of corrupting production. Once
          Alice finishes and writes the new state serial, the lock is automatically released.
        </Callout>

        <StateLockingLab />

        <p>
          In production, configure a <strong>remote backend</strong> such as Amazon S3 (with modern
          native S3 lockfiles via <code className="font-mono text-[13px]">use_lockfile = true</code>{' '}
          introduced in Terraform 1.10+, or a DynamoDB lock table on older versions), Google Cloud
          Storage, Azure Blob Storage, or HCP Terraform:
        </p>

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
    encrypt      = true          # SSE-S3 / KMS encryption at rest
    use_lockfile = true          # Native S3 conditional-write locking (TF 1.10+)!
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
    dynamodb_table = "acme-terraform-locks" # Classic DynamoDB lock table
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
    # GCS provides native object-generation state locking automatically!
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
          explanation="State files store full resource attributes in plaintext (even variables marked sensitive = true), leak secrets into permanent Git history, and lack distributed locking — allowing simultaneous applies to corrupt your infrastructure state."
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 05: Modules, Loops & Lifecycle Rules                      */}
      {/* ================================================================= */}
      <ChapterSection
        id="modules-loops-lifecycle"
        number="05"
        title="Modules, Loops (for_each vs count) & Lifecycle Rules"
        subtitle="Scale cleanly across environments with reusable modules, avoid catastrophic index-shift outages with for_each, and protect stateful production systems with lifecycle guardrails."
        difficulty="Intermediate"
        readTime="6 min read"
      >
        <p>
          As your infrastructure grows, copy-pasting the same 150 lines of VPC, subnet, route table,
          and NAT gateway HCL across <code className="font-mono text-[13px]">dev</code>,{' '}
          <code className="font-mono text-[13px]">staging</code>, and{' '}
          <code className="font-mono text-[13px]">prod</code> becomes unmaintainable.{' '}
          <strong>Modules</strong> are simply functions for infrastructure: a folder of{' '}
          <code className="font-mono text-[13px]">.tf</code> files that accepts{' '}
          <code className="font-mono text-[13px]">variable</code> inputs and returns{' '}
          <code className="font-mono text-[13px]">output</code> values.
        </p>

        <CodeBlock
          filename="environments/prod/main.tf"
          language="hcl"
          code={`# Call a reusable, version-pinned module instead of copy-pasting 200 lines
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.13.0" # ALWAYS pin module versions in production!

  name            = "acme-prod-vpc"
  cidr            = "10.0.0.0/16"
  azs             = ["us-east-1a", "us-east-1b", "us-east-1c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  enable_nat_gateway = true
}`}
        />

        <p>
          Next, two of the sharpest production footguns in Terraform are{' '}
          <strong>replacement ordering</strong> (destroying a live TLS certificate or load balancer
          before its replacement exists) and <strong>index shifting with{' '}
          <code className="font-mono text-[13px]">count</code></strong>. Test both live in the
          two-tab simulator below:
        </p>

        <LifecycleLoopsLab />

        <DeepDive title="Zero-Downtime Refactoring with moved {} Blocks">
          <p>
            Suppose you rename <code className="font-mono text-xs">aws_db_instance.db</code> to{' '}
            <code className="font-mono text-xs">module.database.aws_db_instance.primary</code> while
            cleaning up your codebase. Without help, Terraform thinks you deleted the old database
            and want to create a brand-new empty one — causing an instant production outage!
          </p>
          <p>
            A declarative <code className="font-mono text-xs">moved {}</code> block tells Terraform
            to simply update the resource&apos;s address inside{' '}
            <code className="font-mono text-xs">terraform.tfstate</code> without touching the live
            cloud resource at all:
          </p>
          <CodeBlock
            filename="refactoring.tf"
            language="hcl"
            code={`# Zero-downtime state rename: AWS never sees an API call!
moved {
  from = aws_db_instance.db
  to   = module.database.aws_db_instance.primary
}

# Works for migrating count[0] -> for_each["prod"] too!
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
          explanation='Because count tracks resources by numeric array position ([0], [1], [2]), removing element [1] shifts "prod" from index [2] into index [1] — destroying your real production server at [2] and recreating it at [1]. Always use for_each for named collections!'
        />
      </ChapterSection>

      {/* ================================================================= */}
      {/* CHAPTER 06: GitOps CI/CD & Monitoring-as-Code                     */}
      {/* ================================================================= */}
      <ChapterSection
        id="gitops-monitoring-as-code"
        number="06"
        title="GitOps CI/CD & Monitoring-as-Code"
        subtitle="Never run production terraform apply from a laptop. Automate plan diffs on Pull Requests — and codify uptime monitors, status pages, and on-call policies right alongside your servers."
        difficulty="Advanced"
        readTime="5 min read"
      >
        <p>
          Mature infrastructure teams treat <code className="font-mono text-[13px]">main</code> as
          the single source of truth for production. Instead of sharing admin AWS keys on developer
          laptops, CI/CD runners authenticate via short-lived <strong>OIDC federation</strong>, post
          exact <code className="font-mono text-[13px]">terraform plan</code> diffs directly onto
          Pull Requests for human review, and run{' '}
          <code className="font-mono text-[13px]">terraform apply</code> only after approval and
          merge.
        </p>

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
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {item.badge}
                  </span>
                </div>
                <div className="font-mono text-[10.5px] font-bold text-purple-600 dark:text-purple-400 mb-0.5">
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
          code={`name: Terraform GitOps Pipeline
on:
  pull_request: { branches: [main] }
  push:         { branches: [main] }

permissions:
  id-token: write       # Short-lived OIDC cloud auth (no static AWS keys!)
  pull-requests: write  # Post plan diff as a PR comment

jobs:
  terraform:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3

      - name: Format & Init
        run: |
          terraform fmt -check -recursive
          terraform init -input=false

      - name: Plan on Pull Request
        if: github.event_name == 'pull_request'
        run: terraform plan -no-color -out=tfplan

      - name: Apply on Merge to Main
        if: github.ref == 'refs/heads/main' && github.event_name == 'push'
        run: terraform apply -auto-approve -input=false`}
        />

        <p>
          <strong>Monitoring-as-Code closes the final gap.</strong> Too many teams automate their
          VPCs, Kubernetes clusters, and databases in Terraform — yet forget to set up health
          checks, SSL certificate expiry alerts, status pages, and P1 on-call schedules until{' '}
          <em>after</em> their first outage. Because the{' '}
          <strong>OneUptime Terraform provider</strong> plugs into the exact same DAG, every newly
          provisioned service can automatically launch with live synthetic monitoring, public status
          reporting, and on-call escalation wired from minute zero.
        </p>

        <MonitoringAsCodeLab />

        <Callout type="takeaway" title="You Just Unpacked Production Terraform!">
          <ul className="space-y-1.5 mt-1">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>
                Write <strong>declarative HCL</strong> and let Terraform&apos;s DAG maximize
                parallel creation and reverse-order teardown.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>
                Protect <strong>terraform.tfstate</strong> in encrypted remote backends with atomic
                locking — never in Git.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>
                Default to <code className="font-mono text-xs">for_each</code>, guard stateful
                resources with <code className="font-mono text-xs">lifecycle</code> rules, refactor
                safely with <code className="font-mono text-xs">moved {}</code>, and ship{' '}
                <strong>Monitoring-as-Code</strong> in the same Pull Request!
              </span>
            </li>
          </ul>
        </Callout>
      </ChapterSection>
    </SiteLayout>
  );
}

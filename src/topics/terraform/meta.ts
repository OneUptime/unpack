import type { TopicMeta } from '../../content/types.ts';

export const terraform: TopicMeta = {
  slug: 'terraform',
  headline: 'Terraform, unpacked.',
  next: ['kubernetes', 'sre'],
  lessons: [
    {
      id: 'infrastructure-as-code',
      title: 'Why write infrastructure as code?',
      short: 'Why IaC',
      summary:
        'Instead of clicking through a console, you describe the infrastructure you want in files that can be reviewed, versioned and applied the same way every time.',
      level: 'Beginner',
      minutes: 6,
      keywords: ['iac', 'declarative', 'hcl', 'provider', 'clickops'],
    },
    {
      id: 'plan-and-apply',
      title: 'What does terraform plan actually do?',
      short: 'Plan & apply',
      summary:
        'Terraform compares your code with what exists, prints the exact changes it would make, and only touches your cloud when you apply.',
      level: 'Beginner',
      minutes: 7,
      keywords: ['terraform plan', 'terraform apply', 'create', 'update in place', 'destroy', 'diff'],
    },
    {
      id: 'dependency-graph',
      title: 'How does Terraform know what to create first?',
      short: 'The graph',
      summary:
        'References between resources form a graph; Terraform walks it so dependencies come first and independent resources are built in parallel.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['dag', 'depends_on', 'parallelism', 'references', 'terraform graph'],
    },
    {
      id: 'state',
      title: 'What is Terraform state, and why does it matter so much?',
      short: 'State & drift',
      summary:
        'The state file maps each resource in your code to a real object in the cloud — it is how Terraform knows what it manages and how it spots drift.',
      level: 'Intermediate',
      minutes: 8,
      keywords: ['terraform.tfstate', 'drift', 'refresh', 'import', 'state mv'],
    },
    {
      id: 'remote-state-and-locking',
      title: 'How do teams run Terraform without stepping on each other?',
      short: 'Remote state & locks',
      summary:
        'Remote state keeps one shared copy of the truth, and a lock makes sure only one person can change it at a time.',
      level: 'Intermediate',
      minutes: 7,
      keywords: ['backend', 's3', 'state lock', 'force-unlock', 'collaboration'],
    },
    {
      id: 'lifecycle-and-loops',
      title: 'Why did Terraform want to destroy my database?',
      short: 'Lifecycle & loops',
      summary:
        'Some changes force a replacement; lifecycle rules control how that happens, and for_each keeps resources stable where count would reshuffle them.',
      level: 'Advanced',
      minutes: 8,
      keywords: ['forces replacement', 'create_before_destroy', 'prevent_destroy', 'count', 'for_each'],
    },
    {
      id: 'providers-and-init',
      title: 'What does terraform init actually do?',
      short: 'Providers & init',
      summary:
        'It connects to your backend, downloads the provider plugins that make the real API calls, and records their exact versions and checksums in .terraform.lock.hcl, so every machine plans with the same code.',
      level: 'Advanced',
      minutes: 8,
      keywords: [
        'terraform init',
        'provider',
        'plugin',
        'required_providers',
        'version constraints',
        '.terraform.lock.hcl',
        'init -upgrade',
        'terraform registry',
      ],
    },
    {
      id: 'modules-and-workflow',
      title: 'How do you reuse and scale Terraform?',
      short: 'Modules & workflow',
      summary:
        'Modules package resources into reusable building blocks, and a pull-request workflow turns every change into a reviewed, planned, applied step.',
      level: 'Advanced',
      minutes: 7,
      keywords: ['module', 'variables', 'outputs', 'gitops', 'ci', 'monitoring as code'],
    },
  ],
  outcomes: [
    'Explain how declarative infrastructure as code keeps environments from drifting apart, and read any resource block’s type, name and arguments.',
    'Read a `terraform plan` line by line, catch every `-/+` replacement before it destroys data, and apply exactly the plan that was reviewed.',
    'Predict the order of an apply or destroy from the references between resources, and add `depends_on` only where the code can’t show one.',
    'Inspect the state with `terraform state list`, spot drift in a plan, and share one copy across a team through a remote backend with locking.',
    'Guard against surprise replacements: choose `for_each` over `count` for named items, and add `prevent_destroy` to anything that holds data.',
    'Write reusable modules with inputs and outputs, and send every change through a pull request where someone reads the plan before it is applied.',
  ],
  glossary: [
    {
      term: 'Infrastructure as code',
      def: 'Describing servers, networks, databases and other infrastructure in files that a tool such as Terraform reads and carries out. The files can be reviewed, versioned and applied the same way every time.',
      lesson: 'infrastructure-as-code',
    },
    {
      term: 'Declarative',
      def: 'Describing the end result you want, such as “three servers of this size”, and letting the tool work out the steps. The opposite, imperative, is a list of steps that doesn’t know what already exists.',
      lesson: 'infrastructure-as-code',
    },
    {
      term: 'Idempotent',
      def: 'Safe to repeat: doing it twice gives the same result as doing it once. A second `terraform apply` with nothing changed reports “No changes” and touches nothing.',
      lesson: 'infrastructure-as-code',
    },
    {
      term: 'Provider',
      def: 'A plugin that teaches Terraform one platform’s API, such as AWS, Kubernetes, Cloudflare or GitHub: which resource types exist and how to create, read, update and delete them. `terraform init` downloads it.',
      lesson: 'infrastructure-as-code',
    },
    {
      term: 'Resource',
      def: 'One piece of infrastructure that Terraform manages, written as a `resource` block with a type, a local name and arguments. Type and name together form its address, such as `aws_instance.web`.',
      lesson: 'infrastructure-as-code',
    },
    {
      term: 'Plan',
      def: 'A dry run of your changes. `terraform plan` compares the code with the state and the real world, and lists what it would create (`+`), update (`~`), replace (`-/+`) or destroy (`-`); nothing changes until you apply.',
      lesson: 'plan-and-apply',
    },
    {
      term: 'Dependency graph',
      def: 'The map Terraform draws from the references between resources: a subnet that uses `aws_vpc.main.id` must wait for the VPC. Terraform walks it to build in the right order, creates independent resources in parallel, and destroys in reverse.',
      lesson: 'dependency-graph',
    },
    {
      term: 'State',
      def: 'Terraform’s record of what it built, a JSON file called `terraform.tfstate` by default. For each resource address it holds the real object’s ID and the attributes Terraform last saw, secrets included.',
      lesson: 'state',
    },
    {
      term: 'Drift',
      def: 'A difference between the real infrastructure and what Terraform last recorded, usually from a change made by hand. The next plan finds it and proposes putting things back the way the code says.',
      lesson: 'state',
    },
    {
      term: 'Backend',
      def: 'Where Terraform keeps the state and how it locks it. The default, `local`, is a file in your working folder; teams use a remote one, such as an S3 bucket, so everyone shares one copy.',
      lesson: 'remote-state-and-locking',
    },
    {
      term: 'State lock',
      def: 'A marker that says “a run is using this state right now”. While it exists, other plans and applies on the same state stop or wait, so two runs can’t overwrite each other.',
      lesson: 'remote-state-and-locking',
    },
    {
      term: 'Replacement',
      def: 'What `-/+` means in a plan: a setting can’t change on a live resource, so Terraform destroys it and creates a new one. The new one has a new ID, and anything stored in the old one is gone.',
      lesson: 'lifecycle-and-loops',
    },
    {
      term: 'count and for_each',
      def: 'Two ways to create many resources from one block. `count` tracks the copies by position, `[0]`, `[1]`, `[2]`; `for_each` tracks them by a key you choose, so removing one item leaves the others alone.',
      lesson: 'lifecycle-and-loops',
    },
    {
      term: 'Lifecycle block',
      def: 'A block inside a resource that changes how Terraform treats it. `prevent_destroy` turns any plan that would delete it into an error, `create_before_destroy` builds a replacement before removing the old one, and `ignore_changes` leaves chosen attributes alone.',
      lesson: 'lifecycle-and-loops',
    },
    {
      term: 'Lock file',
      def: '`.terraform.lock.hcl`, written by `terraform init`. It records the exact provider versions and their checksums, so every teammate and every CI run installs the same ones. Commit it.',
      lesson: 'providers-and-init',
    },
    {
      term: 'Module',
      def: 'A folder of `.tf` files used as one unit: variables are its inputs, outputs are its results, and the resources inside stay private. Write a pattern once, then call it for each environment with different values.',
      lesson: 'modules-and-workflow',
    },
  ],
  faq: [
    {
      q: 'Why does Terraform need a state file?',
      a: 'Because your code calls a server `aws_instance.web` while AWS calls it `i-0a1b2c3d4e5f67890`, and something has to remember they are the same server. The state records that link for every resource, so Terraform knows what it manages, what to refresh and what to delete when you remove a block. Lose it, and the next plan tries to create everything again. Keep it in a remote backend with locking, never in Git, because it can contain secrets.',
    },
    {
      q: 'What is the difference between Terraform and Ansible?',
      a: 'Terraform creates and manages the infrastructure itself — networks, servers, databases, DNS records — by comparing your code with what exists and changing only the difference. Ansible was built to configure what runs inside servers: it connects to machines and runs tasks in order, such as installing packages and editing config files. They overlap a little, and many teams use both: Terraform to build the servers, Ansible to set up the software on them.',
    },
    {
      q: 'Should I use Terraform or OpenTofu?',
      a: 'Either is a reasonable choice: nearly everything in this course works in both. OpenTofu is an open-source fork, made in 2023 after HashiCorp moved Terraform to the Business Source License, and is now part of the Linux Foundation. Its `tofu` command reads the same `.tf` files and state, though each tool has since added features the other lacks, such as OpenTofu’s state encryption. Choose by licence terms, your team’s experience and the services you depend on.',
    },
    {
      q: 'Why does Terraform want to destroy and recreate my resource?',
      a: 'Usually because a setting changed that the cloud can’t update on a live resource, such as a bucket’s name or a server’s image. The plan marks it `-/+` and prints `# forces replacement` next to the culprit. Removing one item from a `count` list can do the same to every item after it; `for_each` avoids that. If the resource holds data, don’t apply: revert, or plan a migration, and add `prevent_destroy`.',
    },
    {
      q: 'What happens if I change something by hand that Terraform created?',
      a: 'Terraform spots it on the next plan, because every plan first reads the current settings of everything it manages. It then proposes putting things back the way the code says, so the next apply undoes your change. To keep the change, copy it into the code. If another tool changes that setting on purpose, such as an autoscaler adjusting a server count, tell Terraform to leave it alone with `ignore_changes`.',
    },
    {
      q: 'How do I bring existing infrastructure into Terraform?',
      a: 'Import it. Add an `import` block with the resource’s address and the real object’s ID, plus a matching `resource` block; `terraform plan -generate-config-out=generated.tf` can draft that block for you. Adjust the code until the plan shows only the import and no other changes, then apply, and Terraform manages the object from then on. Import blocks need Terraform 1.5 or later; older versions use the `terraform import` command.',
    },
  ],
  cheatsheet: {
    title: 'The Terraform workflow, command by command',
    items: [
      { cmd: 'terraform init', does: 'Download providers and set up the backend' },
      { cmd: 'terraform init -upgrade', does: 'Move providers to the newest versions your constraints allow' },
      {
        cmd: 'terraform providers lock -platform=linux_amd64 -platform=darwin_arm64',
        does: 'Record provider checksums for every platform your team uses',
      },
      { cmd: 'terraform fmt && terraform validate', does: 'Tidy the code and catch mistakes early' },
      { cmd: 'terraform plan -out=tfplan', does: 'Show what would change and save that exact plan' },
      { cmd: 'terraform apply tfplan', does: 'Apply the saved plan, nothing more' },
      { cmd: 'terraform state list', does: 'Every resource Terraform is tracking' },
      { cmd: 'terraform state show aws_instance.web', does: 'What Terraform knows about one resource' },
      { cmd: 'terraform plan -refresh-only', does: 'Find drift without changing anything' },
      { cmd: 'terraform output', does: 'Print the values your code exports' },
      { cmd: 'terraform graph | dot -Tsvg > graph.svg', does: 'Draw the dependency graph' },
      { cmd: 'terraform force-unlock LOCK_ID', does: 'Release a stuck lock (only if you are sure)' },
      { cmd: 'terraform destroy', does: 'Delete everything this configuration manages' },
    ],
  },
};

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
  cheatsheet: {
    title: 'The Terraform workflow, command by command',
    items: [
      { cmd: 'terraform init', does: 'Download providers and set up the backend' },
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

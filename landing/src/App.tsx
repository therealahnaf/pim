import { useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import {
  ArrowRight,
  Blocks,
  Bot,
  Braces,
  Check,
  ChevronRight,
  CircleDot,
  Code2,
  Copy,
  FileCode2,
  FileText,
  Folder,
  GitBranch,
  GripVertical,
  Layers3,
  LockKeyhole,
  Menu,
  MessageSquareCode,
  Network,
  PackageOpen,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Variable,
  Zap,
} from "lucide-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const editorUrl =
  import.meta.env.VITE_EDITOR_URL?.trim() ||
  (import.meta.env.DEV ? "http://localhost:5173" : "/editor/")

const navItems = [
  ["Product", "#product"],
  ["Features", "#features"],
  ["Workspace", "#workspace"],
  ["Specification", "#specification"],
  ["FAQ", "#faq"],
]

const tocItems = [
  ["00", "Overview", "#product"],
  ["01", "The workflow", "#workflow"],
  ["02", "Authoring tools", "#features"],
  ["03", "Your stack", "#integrations"],
  ["04", "Open specification", "#specification"],
  ["05", "Workspace management", "#workspace"],
  ["06", "Why PIM", "#comparison"],
  ["07", "Open the editor", "#get-started"],
]

const lifecycleSteps = [
  ["01", "Structure", "Start with semantic segments"],
  ["02", "Compose", "Write freely with completion"],
  ["03", "Inspect", "Resolve tokens and issues"],
  ["04", "Review", "Preview the compiled prompt"],
  ["05", "Ship", "Export without format drift"],
]

const features: Array<{
  icon: LucideIcon
  title: string
  copy: string
  kind:
    | "segments"
    | "variables"
    | "lint"
    | "tokens"
    | "lock"
    | "portable"
    | "repair"
  className?: string
}> = [
  {
    icon: Layers3,
    title: "Semantic segments",
    copy: "Turn roles, context, examples and output rules into movable, foldable prompt sections.",
    kind: "segments",
    className: "feature-large",
  },
  {
    icon: Variable,
    title: "Variables in flow",
    copy: "Type @ or {{ to insert declared inputs without remembering placeholder syntax.",
    kind: "variables",
    className: "feature-large",
  },
  {
    icon: ShieldCheck,
    title: "Prompt linting",
    copy: "Catch malformed boundaries, empty sections and repeated instructions as you write.",
    kind: "lint",
    className: "feature-large",
  },
  {
    icon: CircleDot,
    title: "Token intelligence",
    copy: "See model-aware context use by prompt and by segment.",
    kind: "tokens",
  },
  {
    icon: LockKeyhole,
    title: "Safe iteration",
    copy: "Lock stable sections and keep comments out of the compiled prompt.",
    kind: "lock",
  },
  {
    icon: Braces,
    title: "Portable output",
    copy: "Preview exactly, then export clean Markdown, XML or application strings.",
    kind: "portable",
  },
  {
    icon: Sparkles,
    title: "Assisted repair",
    copy: "Package selected issues with a scoped fix request for any capable LLM.",
    kind: "repair",
  },
]

const comparisonRows = [
  [
    "Prompt semantics",
    "Segments, variables, boundaries and roles are first-class—not just text.",
  ],
  [
    "Online workbench",
    "Edit an individual prompt while keeping its files, aliases and workspace config visible.",
  ],
  [
    "Provider neutral",
    "Keep one semantic source while adapting structure and export conventions.",
  ],
  [
    "Local by default",
    "Prompts can remain ordinary files in the directory and workflow you control.",
  ],
  [
    "Stable file mappings",
    "One pim.yaml maps application-facing names to prompt files without owning your runtime.",
  ],
  [
    "Reviewable changes",
    "Plain Markdown source keeps prompt changes readable in ordinary Git reviews.",
  ],
  [
    "Model-aware costs",
    "Token and context feedback appears while the prompt is still being written.",
  ],
  [
    "No lock-in",
    "The workspace specification is designed to travel across tools and runtimes.",
  ],
]

const faqs = [
  {
    q: "What is PIM?",
    a: "PIM is an online prompt editor and workspace manager built on an open prompt workspace specification. It gives prompt projects a shared vocabulary for files, mappings, segments, variables, comments, diagnostics and compiled outputs.",
  },
  {
    q: "What does the workspace manager handle?",
    a: "It opens or initializes a PIM directory, navigates prompt files, maintains stable prompt-name mappings, manages variables and writing shortcuts, and compiles the selected source without taking over model execution.",
  },
  {
    q: "Does it require a particular model provider?",
    a: "No. Provider presets are recommended starting points, not strict requirements. Your source content stays yours while role mappings, separator styles and export rules can adapt.",
  },
  {
    q: "Are token counts and cache savings guaranteed?",
    a: "Token counts identify the selected model or are clearly marked as estimates. PIM can show a cache-friendly prefix, but actual cache hits still depend on the provider, model and an exactly repeated request prefix.",
  },
  {
    q: "Can I keep prompts in Git?",
    a: "That is a core direction of the specification: prompt projects should remain readable, diffable files that can live beside application code and move across editors.",
  },
  {
    q: "Do I have to use the online editor?",
    a: "No. A PIM workspace is an ordinary directory containing pim.yaml and readable .prompt.md files. The online editor follows that open contract; it does not make the files proprietary.",
  },
]

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-mark" aria-label="PIM">
      <span className="brand-glyph" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {!compact && <span>pim</span>}
    </span>
  )
}

function KeyboardHint({ children }: { children: ReactNode }) {
  return <kbd className="key-hint">{children}</kbd>
}

function SectionHeading({
  eyebrow,
  children,
  copy,
  align = "left",
}: {
  eyebrow?: string
  children: ReactNode
  copy: string
  align?: "left" | "center"
}) {
  return (
    <div className={`section-heading section-heading-${align}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2>{children}</h2>
      <p>{copy}</p>
    </div>
  )
}

function CopyButton({
  text,
  label = "Copy",
}: {
  text: string
  label?: string
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  const ariaLabel = label === "Copy" ? "Copy workspace config" : label

  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={handleCopy}
      aria-label={ariaLabel}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : label}
    </Button>
  )
}

function DraftCorners() {
  return (
    <>
      <span className="draft-corner draft-tl" />
      <span className="draft-corner draft-tr" />
      <span className="draft-corner draft-bl" />
      <span className="draft-corner draft-br" />
    </>
  )
}

function EditorPreview() {
  return (
    <div className="editor-window" aria-label="PIM workspace preview">
      <div className="window-bar">
        <div className="window-brand">
          <BrandMark compact /> workspace / support.prompt.md
        </div>
        <div className="window-actions">
          <span>Preview</span>
          <span>Export</span>
          <span className="window-button">
            <Play /> Compile
          </span>
        </div>
      </div>
      <div className="editor-tabs">
        <span className="active">
          <FileCode2 /> support.prompt.md
        </span>
        <span>
          <FileText /> refund-policy.md
        </span>
        <span className="editor-search">
          <Search /> Search workspace
        </span>
      </div>
      <div className="editor-layout">
        <div className="file-panel">
          <div className="panel-label">
            <span>Workspace</span>
            <span>+</span>
          </div>
          <div className="tree-row">
            <ChevronRight />
            <Folder /> prompts
          </div>
          <div className="tree-row indent active">
            <FileCode2 /> support.prompt.md
          </div>
          <div className="tree-row indent">
            <FileCode2 /> triage.prompt.md
          </div>
          <div className="tree-row">
            <ChevronRight />
            <Folder /> context
          </div>
          <div className="panel-label panel-gap">
            <span>Segments</span>
            <span>+</span>
          </div>
          {[
            ["Role", "142"],
            ["Instructions", "284"],
            ["Context", "612"],
            ["Output format", "98"],
          ].map(([name, token]) => (
            <div className="segment-palette-row" key={name}>
              <GripVertical />
              <span>{name}</span>
              <em>{token}</em>
            </div>
          ))}
        </div>

        <div className="code-panel">
          <div className="cache-line">
            <span>Cache-friendly prefix</span>
          </div>
          <div className="code-row segment-open">
            <span className="line-no">01</span>
            <span className="fold">⌄</span>
            <span className="tag">## Role</span>
            <span className="segment-tools">
              <GripVertical />
              <LockKeyhole />
              <Badge variant="outline">142 tokens</Badge>
            </span>
          </div>
          <div className="code-row">
            <span className="line-no">02</span>
            <span />
            <span>You are a precise customer support specialist.</span>
          </div>
          <div className="code-row">
            <span className="line-no">03</span>
            <span />
            <span />
          </div>
          <div className="code-row blank">
            <span className="line-no">04</span>
          </div>
          <div className="code-row segment-open">
            <span className="line-no">05</span>
            <span className="fold">⌄</span>
            <span className="tag">## Instructions</span>
            <span className="segment-tools">
              <GripVertical />
              <LockKeyhole />
              <Badge variant="outline">284 tokens</Badge>
            </span>
          </div>
          <div className="code-row">
            <span className="line-no">06</span>
            <span />
            <span>Answer using only the supplied policy context.</span>
          </div>
          <div className="code-row issue">
            <span className="line-no">07</span>
            <span />
            <span>Never invent an exception to the refund policy.</span>
          </div>
          <div className="code-row">
            <span className="line-no">08</span>
            <span />
            <span />
          </div>
          <div className="code-row blank">
            <span className="line-no">09</span>
          </div>
          <div className="code-row segment-open variable-boundary">
            <span className="line-no">10</span>
            <span className="fold">⌄</span>
            <span className="tag">## Request</span>
            <span className="segment-tools">
              <GripVertical />
              <Badge variant="outline">63 tokens</Badge>
            </span>
          </div>
          <div className="code-row">
            <span className="line-no">11</span>
            <span />
            <span>
              Customer: <mark>{"{{customer_message}}"}</mark>
            </span>
          </div>
          <div className="code-row">
            <span className="line-no">12</span>
            <span />
            <span>
              Audience: <mark>{"{{audience}}"}</mark>
            </span>
          </div>
          <div className="code-row">
            <span className="line-no">13</span>
            <span />
            <span />
          </div>
          <div className="completion-popover">
            <div>
              <Variable /> Variables <KeyboardHint>↵</KeyboardHint>
            </div>
            <span className="selected">
              <i>V</i> audience <em>string</em>
            </span>
            <span>
              <i>V</i> customer_message <em>string</em>
            </span>
            <span>
              <i>V</i> account_tier <em>enum</em>
            </span>
          </div>
        </div>

        <div className="inspect-panel">
          <div className="panel-label">Available context</div>
          <div className="context-number">
            <strong>1,398</strong>
            <span>/ 128k tokens</span>
          </div>
          <div className="context-bar">
            <i />
            <b />
          </div>
          <div className="context-legend">
            <span>
              <i /> prompt 1.1%
            </span>
            <span>
              <b /> reusable 71%
            </span>
          </div>
          <div className="panel-label panel-gap">
            Issues <Badge variant="outline">2</Badge>
          </div>
          <div className="issue-card warning">
            <span>
              <Sparkles />
            </span>
            <div>
              <strong>Near-duplicate instruction</strong>
              <p>Lines 7 and 19 may repeat the same constraint.</p>
              <button>Review both locations</button>
            </div>
          </div>
          <div className="issue-card">
            <span>
              <Braces />
            </span>
            <div>
              <strong>Estimated token count</strong>
              <p>Tokenizer fallback is active for this model.</p>
            </div>
          </div>
          <div className="inspect-footer">
            <CircleDot /> All changes saved locally
          </div>
        </div>
      </div>
      <div className="status-bar">
        <span>
          <GitBranch /> main
        </span>
        <span>
          <Check /> 0 errors
        </span>
        <span className="status-spacer" />
        <span>XML</span>
        <span>OpenAI · GPT-5</span>
        <span>Ln 11, Col 24</span>
      </div>
    </div>
  )
}

function FeatureIllustration({
  kind,
}: {
  kind: (typeof features)[number]["kind"]
}) {
  if (kind === "segments") {
    return (
      <div className="feature-visual visual-segments">
        {[
          ["Role", "142"],
          ["Context", "612"],
          ["Output", "98"],
        ].map(([name, count]) => (
          <span key={name}>
            <GripVertical />
            {name}
            <em>{count}</em>
          </span>
        ))}
      </div>
    )
  }
  if (kind === "variables") {
    return (
      <div className="feature-visual visual-variables">
        <span>
          Write for <mark>@audience</mark>
        </span>
        <div>
          <Variable /> audience <em>string</em>
        </div>
        <div>
          <Variable /> tone <em>enum</em>
        </div>
      </div>
    )
  }
  if (kind === "lint") {
    return (
      <div className="feature-visual visual-lint">
        <code>&lt;instructions&gt;</code>
        <code>Keep answers concise.</code>
        <code className="lint-error">&lt;/instruction&gt;</code>
        <span>Boundary name does not match</span>
      </div>
    )
  }
  if (kind === "tokens") {
    return (
      <div className="feature-visual visual-tokens">
        <div>
          <i style={{ width: "72%" }} />
          <b style={{ width: "48%" }} />
        </div>
        <p>
          <strong>4,128</strong> / 128k <span>3.2%</span>
        </p>
      </div>
    )
  }
  if (kind === "lock") {
    return (
      <div className="feature-visual visual-lock">
        <span>
          <GripVertical />
          <LockKeyhole /> Core instructions <em>locked</em>
        </span>
        <p># This note stays in the project</p>
      </div>
    )
  }
  if (kind === "portable") {
    return (
      <div className="feature-visual visual-portable">
        <span>MD</span>
        <ArrowRight />
        <span className="active">PIM</span>
        <ArrowRight />
        <span>XML</span>
        <ArrowRight />
        <span>{"{}"}</span>
      </div>
    )
  }
  return (
    <div className="feature-visual visual-repair">
      <span>
        <Check /> Duplicate instruction
      </span>
      <span>
        <Check /> Unclosed boundary
      </span>
      <button>
        <Sparkles /> Copy fix request
      </button>
    </div>
  )
}

function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const configSnippet = `spec: pim/v0.1\nworkspace:\n  name: support-prompts\n  promptDirectory: prompts\n\nagents:\n  support: agents/support.prompt.md\n\nvariables:\n  customer_name:\n    required: true`
  const promptSnippet = `## Role\n\nYou are a careful support specialist.\n\n## Request\n\nHelp {{customer_name}} with their request.`

  function goTo(id: string) {
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" })
    setMobileOpen(false)
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <BrandMark />
          <span className="version-pill">SPEC / 0.1</span>
        </div>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <div className="topbar-actions">
          <Button
            variant="ghost"
            size="sm"
            className="github-button"
            onClick={() => goTo("#specification")}
          >
            <FileText /> Read the spec
          </Button>
          <Button size="sm" render={<a href={editorUrl} />}>
            Open editor <ArrowRight />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="mobile-menu"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            <Menu />
          </Button>
        </div>
        {mobileOpen && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {navItems.map(([label, href]) => (
              <button key={href} onClick={() => goTo(href)}>
                {label}
                <ChevronRight />
              </button>
            ))}
          </nav>
        )}
      </header>

      <div className="page-grid">
        <aside className="left-rail">
          <div className="rail-block">
            <p className="rail-title">PIM workspace</p>
            <a href={editorUrl}>
              <span>Online editor</span>
              <em>Open</em>
            </a>
            <a href="#workspace">
              <span>Workspace manager</span>
              <em>Ready</em>
            </a>
            <a href="#specification">
              <span>Open specification</span>
              <em>Draft</em>
            </a>
          </div>
          <div className="rail-block">
            <p className="rail-title">What PIM manages</p>
            <span>Prompt source</span>
            <span>Semantic segments</span>
            <span>Variables & comments</span>
            <span>Name-to-file mappings</span>
            <span>Compiled outputs</span>
          </div>
          <div className="rail-block">
            <p className="rail-title">Project principles</p>
            <span>Local first</span>
            <span>Human readable</span>
            <span>Provider neutral</span>
            <span>Runtime neutral</span>
          </div>
          <div className="rail-status">
            <i />
            <span>
              <strong>Specification status</strong>pim/v0.1 draft
            </span>
          </div>
        </aside>

        <main>
          <section className="hero content-width" id="product">
            <div className="hero-frame">
              <DraftCorners />
              <div className="hero-proof">
                <span>
                  <CircleDot /> ONLINE EDITOR
                </span>
                <span>Follows pim/v0.1</span>
                <span>Your files stay portable</span>
              </div>
              <div className="hero-copy">
                <p className="eyebrow">
                  Online prompt editor + workspace manager
                </p>
                <h1>
                  <span className="highlight">Write every prompt.</span>
                  <br />
                  <span className="highlight">Manage the workspace.</span>
                </h1>
                <p className="hero-lede">
                  Structure, validate, organize and compile the prompts behind
                  your AI application in one browser workbench—using an open
                  file format you can keep in Git.
                </p>
                <div className="hero-actions">
                  <Button size="lg" render={<a href={editorUrl} />}>
                    Open PIM editor <ArrowRight />
                    <KeyboardHint>↵</KeyboardHint>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => goTo("#specification")}
                  >
                    <FileText /> Explore the specification
                  </Button>
                </div>
                <div className="proof-line">
                  {[
                    [CircleDot, "Live tokens"],
                    [ShieldCheck, "Prompt linting"],
                    [Variable, "Variables"],
                    [Layers3, "Segments"],
                    [Zap, "Cache guidance"],
                  ].map(([Icon, label]) => (
                    <span key={label as string}>
                      {typeof Icon !== "string" && (
                        <Icon className="proof-icon" />
                      )}
                      {label as string}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section
            className="product-demo content-width"
            aria-labelledby="demo-title"
          >
            <div className="demo-heading">
              <p id="demo-title">
                Edit one prompt. Understand the whole workspace.
              </p>
              <div>
                <span className="active" /> <span /> <span />
              </div>
            </div>
            <EditorPreview />
          </section>

          <section className="workflow-section content-width" id="workflow">
            <SectionHeading copy="Turn prompt engineering into a visible, repeatable editing loop. Every action preserves the structure around your words.">
              Structure, inspect, improve —{" "}
              <span className="highlight-inline">repeat.</span>
            </SectionHeading>
            <div className="lifecycle-diagram">
              <div className="lifecycle-rail" />
              {lifecycleSteps.map(([num, title, copy], index) => (
                <div
                  className="lifecycle-card"
                  key={title}
                  style={{
                    transform: `translateY(${index % 2 === 0 ? 6 : -6}px) rotate(-4deg)`,
                  }}
                >
                  <span>{num}</span>
                  <strong>{title}</strong>
                  <p>{copy}</p>
                  <ArrowRight />
                </div>
              ))}
            </div>
            <div className="wide-callout">
              <div>
                <p className="eyebrow">The PIM workspace model</p>
                <strong>One readable source for every prompt.</strong>
                <span>
                  Map stable names to files, declare shared authoring metadata,
                  and compile each prompt for its destination.
                </span>
              </div>
              <Button variant="outline" onClick={() => goTo("#specification")}>
                Explore the model <ArrowRight />
              </Button>
            </div>
          </section>

          <section className="features-section content-width" id="features">
            <SectionHeading copy="The writing environment understands the anatomy of a prompt, then stays out of your way.">
              All the authoring tools.{" "}
              <span className="highlight-inline">
                One integrated workspace.
              </span>
            </SectionHeading>
            <div className="feature-grid">
              {features.map(({ icon: Icon, title, copy, kind, className }) => (
                <article
                  className={`feature-card ${className ?? ""}`}
                  key={title}
                >
                  <div className="feature-card-copy">
                    <Icon />
                    <h3>{title}</h3>
                    <p>{copy}</p>
                  </div>
                  <FeatureIllustration kind={kind} />
                </article>
              ))}
            </div>
            <div className="quote-strip">
              <div className="avatar-stack">
                <span>AI</span>
                <span>PM</span>
                <span>DX</span>
              </div>
              <p>
                <strong>Familiar like a code editor.</strong> Legible like a
                document. Structured like a compiler.
              </p>
              <Button variant="outline" onClick={() => goTo("#specification")}>
                Product principles <ArrowRight />
              </Button>
            </div>
          </section>

          <section
            className="integrations-section content-width"
            id="integrations"
          >
            <SectionHeading copy="The online workbench manages portable prompt source upstream of models, evaluations and deployment—not in place of them.">
              Works with <span className="highlight-inline">your stack.</span>
            </SectionHeading>
            <div className="stack-grid">
              <div className="stack-card full">
                <p>Workspace formats</p>
                <div className="logo-row">
                  {[
                    "pim.yaml",
                    ".prompt.md",
                    "Markdown",
                    "XML",
                    "Plain text",
                    "f-string",
                    "Docstring",
                  ].map((x) => (
                    <span key={x}>
                      <FileCode2 />
                      {x}
                    </span>
                  ))}
                </div>
              </div>
              <div className="stack-card">
                <p>Application frameworks</p>
                <div className="logo-row compact">
                  {[
                    "Vercel AI SDK",
                    "LangChain",
                    "LlamaIndex",
                    "Semantic Kernel",
                    "Custom runtimes",
                    "Any Git repo",
                  ].map((x) => (
                    <span key={x}>
                      <Blocks />
                      {x}
                    </span>
                  ))}
                </div>
              </div>
              <div className="stack-card">
                <p>Model providers</p>
                <div className="logo-row compact">
                  {[
                    "OpenAI",
                    "Anthropic",
                    "Google",
                    "Mistral",
                    "Cohere",
                    "Local models",
                  ].map((x) => (
                    <span key={x}>
                      <Bot />
                      {x}
                    </span>
                  ))}
                </div>
              </div>
              <div className="stack-card full integration-map">
                <p>One workspace from authoring to application.</p>
                <div>
                  <span>
                    <Code2 /> Online editor
                  </span>
                  <i />
                  <span>
                    <Folder /> Prompt files
                  </span>
                  <i />
                  <span className="hub">
                    <BrandMark compact />
                  </span>
                  <i />
                  <span>
                    <GitBranch /> Git
                  </span>
                  <i />
                  <span>
                    <Blocks /> Your app
                  </span>
                </div>
                <small>
                  The open workspace remains the source of truth; the editor is
                  its reference interface.
                </small>
              </div>
            </div>
          </section>

          <section className="spec-section content-width" id="specification">
            <SectionHeading copy="Prompts should remain portable assets—not opaque records trapped in one product.">
              <span className="highlight-inline">Open workspace.</span> Open
              specification.
            </SectionHeading>
            <div className="matrix-grid">
              <article>
                <span className="matrix-number">00</span>
                <HardDriveIcon />
                <h3>Local-first projects</h3>
                <p>
                  Keep human-readable prompt source beside the code, documents
                  and context it serves.
                </p>
                <div className="mini-files">
                  <span>
                    <Folder /> prompts/
                  </span>
                  <span>
                    <FileCode2 /> support.prompt.md
                  </span>
                  <span>
                    <FileText /> pim.yaml
                  </span>
                </div>
              </article>
              <article>
                <span className="matrix-number">01</span>
                <PackageOpen />
                <h3>An open semantic model</h3>
                <p>
                  Segments, variables, boundaries, roles and compiled targets
                  share a stable vocabulary.
                </p>
                <div className="schema-chain">
                  <span>source</span>
                  <ArrowRight />
                  <span>AST</span>
                  <ArrowRight />
                  <span>target</span>
                </div>
              </article>
              <article>
                <span className="matrix-number">02</span>
                <Network />
                <h3>Tools can interoperate</h3>
                <p>
                  The browser editor, application code and repository checks can
                  read the same workspace contract.
                </p>
                <div className="node-map">
                  <i />
                  <i />
                  <i />
                  <b>PIM</b>
                  <i />
                  <i />
                </div>
              </article>
              <article>
                <span className="matrix-number">03</span>
                <GitBranch />
                <h3>Versioned like code</h3>
                <p>
                  Review prompt changes in Git and evolve provider metadata
                  without hiding assumptions.
                </p>
                <div className="commit-list">
                  <span>
                    <i /> Refine refund guardrail <em>+12 −4</em>
                  </span>
                  <span>
                    <i /> Add audience variable <em>+3</em>
                  </span>
                </div>
              </article>
            </div>
          </section>

          <section className="agents-section content-width" id="workspace">
            <SectionHeading copy="PIM keeps the file you are writing connected to the names, variables and compiler targets used by the wider prompt project.">
              Edit the prompt.{" "}
              <span className="highlight-inline">Manage its workspace.</span>
            </SectionHeading>
            <div className="agents-grid">
              <article className="agent-main-card">
                <div className="card-topline">
                  <div>
                    <Folder />
                    <span>
                      <strong>Customer support prompts</strong>
                      <small>Mounted PIM workspace</small>
                    </span>
                  </div>
                  <Badge variant="outline">Available now</Badge>
                </div>
                <p>
                  Open a directory in the browser, navigate its prompt files,
                  and maintain the stable names your application uses without
                  moving prompt ownership into a proprietary database.
                </p>
                <div className="agent-benefits">
                  <span>
                    <FileText />
                    <strong>Files stay source</strong>
                    <small>Markdown remains readable anywhere.</small>
                  </span>
                  <span>
                    <Network />
                    <strong>Stable aliases</strong>
                    <small>Names resolve through pim.yaml.</small>
                  </span>
                  <span>
                    <GitBranch />
                    <strong>Git ready</strong>
                    <small>Every edit remains reviewable.</small>
                  </span>
                </div>
                <div className="terminal-window">
                  <div>
                    <span>pim / support-prompts</span>
                    <em>pim/v0.1</em>
                  </div>
                  <p>
                    <FileText /> pim.yaml
                  </p>
                  <p>
                    <Check /> agent:support → agents/support.prompt.md
                  </p>
                  <p>
                    <Check /> prompt:classify_ticket →
                    tasks/classify-ticket.prompt.md
                  </p>
                  <p>
                    <i>→</i> 4 prompt files · 3 variables · 0 errors
                  </p>
                  <p>
                    <i>→</i> Markdown, XML and plain targets ready
                  </p>
                </div>
              </article>
              <div className="agent-side-stack">
                {[
                  [
                    "00",
                    FileText,
                    "pim.yaml",
                    "Portable workspace identity, mappings and authoring metadata.",
                  ],
                  [
                    "01",
                    FileCode2,
                    ".prompt.md",
                    "Canonical Markdown source with semantic heading boundaries.",
                  ],
                  [
                    "02",
                    Network,
                    "Name → file maps",
                    "Stable application names without duplicating prompt content.",
                  ],
                  [
                    "03",
                    Code2,
                    "Browser workbench",
                    "Edit, validate, compile and save through one interface.",
                  ],
                ].map(([num, Icon, title, copy]) => (
                  <article key={num as string}>
                    <span>{num as string}</span>
                    {typeof Icon !== "string" && <Icon />}
                    <h3>{title as string}</h3>
                    <p>{copy as string}</p>
                    <ChevronRight />
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="governance-section content-width">
            <SectionHeading copy="Start as a single local project. Grow into review, policy and shared libraries without rewriting your prompt source.">
              Individual speed.{" "}
              <span className="highlight-inline">Team-scale trust.</span>
            </SectionHeading>
            <div className="governance-grid">
              <article>
                <p className="eyebrow">Architecture</p>
                <h3>Readable at every layer</h3>
                <ul>
                  <li>
                    <Check /> Plain files as the durable source
                  </li>
                  <li>
                    <Check /> Deterministic compilation
                  </li>
                  <li>
                    <Check /> Versioned provider metadata
                  </li>
                  <li>
                    <Check /> Escape-safe exported output
                  </li>
                </ul>
                <div className="layer-diagram">
                  <span>WORKSPACE</span>
                  <span>SEMANTIC MODEL</span>
                  <span>COMPILED TARGETS</span>
                </div>
              </article>
              <article>
                <p className="eyebrow">Trust & governance</p>
                <h3>Human control stays explicit</h3>
                <ul>
                  <li>
                    <LockKeyhole /> Protect stable instructions
                  </li>
                  <li>
                    <MessageSquareCode /> Preserve non-exported comments
                  </li>
                  <li>
                    <ShieldCheck /> Explain issue confidence
                  </li>
                  <li>
                    <GitBranch /> Review every meaningful change
                  </li>
                </ul>
                <div className="approval-card">
                  <ShieldCheck />
                  <span>
                    <strong>Ready for review</strong>
                    <small>2 semantic changes · 0 errors</small>
                  </span>
                  <Button size="xs">Review diff</Button>
                </div>
              </article>
            </div>
          </section>

          <section className="comparison-section content-width" id="comparison">
            <SectionHeading copy="Chat boxes run messages. Code editors edit text. LLMOps platforms manage execution. PIM specializes in how prompts are authored.">
              Why use <span className="highlight-inline">PIM?</span>
            </SectionHeading>
            <div
              className="comparison-table"
              role="table"
              aria-label="Why PIM is different"
            >
              <div className="comparison-header" role="row">
                <span role="columnheader">The PIM difference</span>
                <span role="columnheader">What it changes</span>
              </div>
              {comparisonRows.map(([label, copy]) => (
                <div className="comparison-row" role="row" key={label}>
                  <strong role="cell">{label}</strong>
                  <p role="cell">{copy}</p>
                </div>
              ))}
            </div>
          </section>

          <section
            className="get-started-section content-width"
            id="get-started"
          >
            <div className="get-started-heading">
              <div>
                <p className="eyebrow">Start in the browser</p>
                <h2>
                  <span className="highlight-inline">
                    Give every prompt a home
                  </span>
                  <br />
                  your application can understand.
                </h2>
              </div>
              <div>
                <Button size="lg" render={<a href={editorUrl} />}>
                  Open PIM editor <ArrowRight />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => goTo("#specification")}
                >
                  <FileText /> Read the draft spec
                </Button>
              </div>
            </div>
            <div className="starter-panel">
              <div className="starter-tabs">
                <span className="active">
                  <FileText /> pim.yaml
                </span>
                <span>
                  <FileCode2 /> Prompt source
                </span>
                <span>
                  <Braces /> Compiled targets
                </span>
              </div>
              <div className="starter-content">
                <div className="config-tree">
                  <p>support-prompts/</p>
                  <span>
                    <FileText /> pim.yaml
                  </span>
                  <span>
                    <Folder /> prompts
                  </span>
                  <span className="indent">
                    <Folder /> agents
                  </span>
                  <span className="indent">
                    <FileCode2 /> support.prompt.md
                  </span>
                  <span className="indent">
                    <Folder /> tasks
                  </span>
                  <span className="indent">
                    <FileCode2 /> classify-ticket.prompt.md
                  </span>
                </div>
                <div className="code-snippets">
                  <div className="code-snippet">
                    <div>
                      <span>pim.yaml</span>
                      <CopyButton text={configSnippet} />
                    </div>
                    <pre>{configSnippet}</pre>
                  </div>
                  <div className="code-snippet agent-prompt">
                    <div>
                      <span>support.prompt.md</span>
                      <CopyButton text={promptSnippet} label="Copy prompt" />
                    </div>
                    <pre>{promptSnippet}</pre>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="faq-section content-width" id="faq">
            <div>
              <p className="eyebrow">Questions & answers</p>
              <h2>
                Built in the open,
                <br />
                explained clearly.
              </h2>
            </div>
            <Accordion defaultValue={["faq-0"]}>
              {faqs.map(({ q, a }, index) => (
                <AccordionItem value={`faq-${index}`} key={q}>
                  <AccordionTrigger>{q}</AccordionTrigger>
                  <AccordionContent>
                    <p>{a}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <footer className="footer content-width">
            <div className="footer-social">
              <BrandMark />
              <p>
                The online prompt editor and manager built on an open prompt
                workspace specification.
              </p>
              <div>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Open PIM editor"
                  render={<a href={editorUrl} />}
                >
                  <Code2 />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Read the specification"
                  onClick={() => goTo("#specification")}
                >
                  <FileText />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Read common questions"
                  onClick={() => goTo("#faq")}
                >
                  <MessageSquareCode />
                </Button>
              </div>
            </div>
            <div className="footer-links">
              <div>
                <strong>Product</strong>
                <a href="#features">Features</a>
                <a href="#workflow">Workflow</a>
                <a href="#comparison">Why PIM</a>
                <a href="#get-started">Get started</a>
              </div>
              <div>
                <strong>Specification</strong>
                <a href="#specification">Workspace model</a>
                <a href="#workspace">File mappings</a>
                <a href="#get-started">Example workspace</a>
                <a href="#faq">FAQ</a>
              </div>
              <div>
                <strong>Use cases</strong>
                <span>AI applications</span>
                <span>Prompt specialists</span>
                <span>Knowledge work</span>
                <span>Teams & agencies</span>
              </div>
              <div>
                <strong>Principles</strong>
                <span>Open</span>
                <span>Local first</span>
                <span>Provider neutral</span>
                <span>Human controlled</span>
              </div>
            </div>
            <div className="footer-bottom">
              <span>© 2026 PIM contributors</span>
              <span>pim/v0.1 draft · Local-first files · Runtime neutral</span>
              <a href="#product">Back to top ↑</a>
            </div>
          </footer>
        </main>

        <aside className="right-rail">
          <p className="rail-title">On this page</p>
          <nav>
            {tocItems.map(([num, label, href]) => (
              <a href={href} key={href}>
                <span>{num}</span>
                {label}
              </a>
            ))}
          </nav>
          <div className="right-rail-bottom">
            <p>Write prompts like they matter.</p>
            <span>Structure · manage · compile</span>
            <Button size="sm" render={<a href={editorUrl} />}>
              Open editor <ArrowRight />
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}

function HardDriveIcon() {
  return (
    <span className="hard-drive-icon">
      <span />
      <span />
      <i />
    </span>
  )
}

export default App

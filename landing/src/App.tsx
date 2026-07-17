import { useState } from "react"
import type { LucideIcon } from "lucide-react"
import {
  ArrowRight,
  AtSign,
  Blocks,
  Braces,
  Check,
  ChevronRight,
  CircleAlert,
  Code2,
  Command,
  Copy,
  Eye,
  FileOutput,
  Gauge,
  GripVertical,
  Layers3,
  LockKeyhole,
  Menu,
  Moon,
  MoveVertical,
  PanelLeft,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  X,
} from "lucide-react"

import { ThemeProvider, useTheme } from "@/components/theme-provider"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

const navItems = [
  { label: "Product", href: "#product" },
  { label: "Workflow", href: "#workflow" },
  { label: "Open source", href: "#open-source" },
  { label: "FAQ", href: "#faq" },
]

const proofItems = [
  "Live token counts",
  "Prompt linting",
  "Typed variables",
  "Segment navigation",
  "Cache guidance",
]

type Feature = {
  eyebrow: string
  title: string
  description: string
  icon: LucideIcon
  visual: "segments" | "editor" | "diagnostics" | "portable" | "repair"
}

const features: Feature[] = [
  {
    eyebrow: "Structure",
    title: "Compose with reusable segments",
    description:
      "Turn system rules, context, examples, and output contracts into movable building blocks instead of one fragile wall of text.",
    icon: Layers3,
    visual: "segments",
  },
  {
    eyebrow: "Semantic editing",
    title: "Edit the prompt, not the syntax",
    description:
      "Fold, lock, reorder, and navigate sections while the editor keeps source text and the segment library in sync.",
    icon: Code2,
    visual: "editor",
  },
  {
    eyebrow: "Intelligence",
    title: "Catch problems while they are cheap",
    description:
      "See malformed boundaries, duplicated instructions, token pressure, and cache-breaking content before a request reaches a model.",
    icon: ScanSearch,
    visual: "diagnostics",
  },
  {
    eyebrow: "Portability",
    title: "Move cleanly from idea to production",
    description:
      "Preview the compiled result, preserve project comments, and export reliable Markdown, strings, or structured project files.",
    icon: FileOutput,
    visual: "portable",
  },
  {
    eyebrow: "Assisted repair",
    title: "Ask for fixes without losing intent",
    description:
      "Package selected issues with the prompt and a constrained repair instruction that preserves variables, names, and output requirements.",
    icon: Sparkles,
    visual: "repair",
  },
]

const workflow = [
  {
    number: "01",
    title: "Choose a provider",
    text: "Start with recommended structure and role mappings for OpenAI, Anthropic, or Google.",
    icon: Blocks,
  },
  {
    number: "02",
    title: "Compose in segments",
    text: "Drag in sections, type naturally, add variables, and keep request-specific content in the right place.",
    icon: MoveVertical,
  },
  {
    number: "03",
    title: "Inspect as you write",
    text: "Watch tokens, cache boundaries, and actionable issues update alongside the prompt.",
    icon: Gauge,
  },
  {
    number: "04",
    title: "Preview and export",
    text: "Review exactly what the model receives, then copy or export it in the format your application needs.",
    icon: FileOutput,
  },
]

const comparisonRows = [
  ["Visible prompt structure", "Manual", "Partial", "Native"],
  ["Live issues and token pressure", "No", "Varies", "Built in"],
  ["Provider-aware authoring", "No", "Runtime-first", "Authoring-first"],
  ["Portable source and clean output", "Manual", "Platform-bound", "Both"],
  ["Safe assisted repair", "No", "Generic chat", "Issue-scoped"],
]

const faqs = [
  {
    question: "Is this another model playground?",
    answer:
      "No. A playground helps you run prompts. The Prompt Development Environment is the upstream authoring layer: it helps you structure, validate, optimize, and export prompts before they enter a playground, evaluation system, or application.",
  },
  {
    question: "Does it force one prompt format?",
    answer:
      "No. Segments are semantic, while their rendered boundaries can be XML, Markdown, or another supported style. Provider presets are recommended defaults rather than strict requirements, and your content remains yours.",
  },
  {
    question: "Are token counts and cache indicators exact?",
    answer:
      "Model-specific tokenizers can provide exact counts where available; otherwise the interface labels the value as an estimate. The cache-friendly prefix is guidance—not a promise of a cache hit—because real caching still requires identical request prefixes.",
  },
  {
    question: "Can I keep notes that are not sent to the model?",
    answer:
      "Yes. Project comments stay in the editable source file but are omitted from the compiled prompt, normal copy actions, previews, and token counts.",
  },
  {
    question: "Who is it for?",
    answer:
      "It is designed for developers building AI products, teams maintaining large prompt libraries, and people who use AI seriously for research, operations, writing, and other repeatable work.",
  },
  {
    question: "Will the project be open source?",
    answer:
      "The direction is an open, local-first authoring foundation with portable project files. Teams should be able to own their prompt source and connect it to the runtime, evaluation, and observability tools they already use.",
  },
]

function BrandMark() {
  return (
    <a href="#top" className="brand" aria-label="Prompt PDE home">
      <span className="brand-mark" aria-hidden="true">
        <span>p</span>
        <span className="brand-cursor" />
      </span>
      <span className="brand-name">Prompt PDE</span>
      <span className="brand-version">alpha</span>
    </a>
  )
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const isDark = theme === "dark"

  return (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Use light theme" : "Use dark theme"}
      className="theme-toggle"
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  )
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="site-header">
      <div className="page-shell header-inner">
        <BrandMark />
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <Button
            size="sm"
            className="header-cta"
            onClick={() => document.querySelector("#product")?.scrollIntoView()}
          >
            See it in action <ArrowRight />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="mobile-menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {menuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
            >
              {item.label} <ChevronRight />
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}

function EditorMockup() {
  return (
    <div
      className="editor-frame"
      aria-label="Prompt Development Environment product preview"
    >
      <div className="editor-titlebar">
        <div className="window-controls" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="editor-file">
          <Braces /> support-agent.prompt
          <span className="saved-dot" />
        </div>
        <div className="editor-actions">
          <span className="editor-status">
            <span /> All checks passed
          </span>
          <button type="button">
            <Eye /> Preview
          </button>
          <button type="button" className="copy-button">
            <Copy /> Copy
          </button>
        </div>
      </div>
      <div className="editor-workspace">
        <aside className="segment-panel">
          <div className="panel-label">
            <span>Segments</span>
            <button type="button" aria-label="Add segment">
              +
            </button>
          </div>
          <div className="segment-list">
            {[
              ["Personality", "128"],
              ["Context", "242"],
              ["Examples", "396"],
              ["User input", "38"],
              ["Output format", "86"],
            ].map(([label, tokens], index) => (
              <div
                className={cn("segment-item", index === 1 && "is-active")}
                key={label}
              >
                <GripVertical />
                <span>{label}</span>
                <small>{tokens}</small>
              </div>
            ))}
          </div>
          <div className="shortcut-block">
            <div className="panel-label">
              <span>Shortcuts</span>
              <button type="button">+</button>
            </div>
            <span className="shortcut-chip">IMPORTANT…</span>
            <span className="shortcut-chip">ALWAYS DO…</span>
          </div>
        </aside>

        <div className="code-panel">
          <div className="editor-tabs">
            <span className="active-tab">Source</span>
            <span>Compiled</span>
            <span className="model-tab">
              Anthropic <ChevronRight />
            </span>
          </div>
          <div className="code-scroll">
            <div className="code-line muted-line">
              <span className="line-number">1</span>
              <span className="comment">
                // Internal note: keep the tone direct
              </span>
            </div>
            <div className="code-block is-locked">
              <div className="code-gutter">
                <span>2</span>
                <span>3</span>
                <span>4</span>
              </div>
              <div className="block-tools">
                <MoveVertical />
                <LockKeyhole />
              </div>
              <div className="code-content">
                <span className="tag">&lt;personality&gt;</span>
                <p>
                  You are a precise support specialist. Be calm, useful, and
                  concise.
                </p>
                <span className="tag">&lt;/personality&gt;</span>
              </div>
              <span className="token-badge">128 t</span>
            </div>
            <div className="cache-marker">
              <span /> cache-friendly prefix
            </div>
            <div className="code-block is-selected">
              <div className="code-gutter">
                <span>6</span>
                <span>7</span>
                <span>8</span>
                <span>9</span>
              </div>
              <div className="block-tools">
                <MoveVertical />
                <LockKeyhole />
              </div>
              <div className="code-content">
                <span className="tag">&lt;context&gt;</span>
                <p>
                  Answer using the product policy below. If information is
                  missing, ask one focused question.
                </p>
                <p className="variable-line">
                  Audience: <mark>@customer_type</mark>
                  <span className="fake-caret" />
                </p>
                <span className="tag">&lt;/context&gt;</span>
              </div>
              <span className="token-badge">242 t</span>
            </div>
            <div className="code-block compact-block">
              <div className="code-gutter">
                <span>11</span>
                <span>12</span>
              </div>
              <div className="block-tools">
                <MoveVertical />
                <LockKeyhole />
              </div>
              <div className="code-content">
                <span className="tag">&lt;user_input&gt;</span>
                <p>
                  <mark>@request</mark>
                </p>
                <span className="tag">&lt;/user_input&gt;</span>
              </div>
              <span className="token-badge">38 t</span>
            </div>
          </div>
        </div>

        <aside className="tools-panel">
          <div className="panel-label">
            <span>Inspector</span>
            <PanelLeft />
          </div>
          <div className="tool-group">
            <label>Provider</label>
            <div className="select-mock">
              <span className="provider-dot">A</span> Anthropic <ChevronRight />
            </div>
          </div>
          <div className="tool-group">
            <div className="token-head">
              <label>Available context</label>
              <strong>1,182 / 200k</strong>
            </div>
            <div className="context-bar">
              <span className="cached-tokens" />
              <span className="used-tokens" />
            </div>
            <div className="context-legend">
              <span>
                <i className="used-key" /> Used 1,182
              </span>
              <span>
                <i className="cache-key" /> Cache-friendly 766
              </span>
            </div>
          </div>
          <Separator />
          <div className="tool-group issues-group">
            <div className="issues-title">
              <label>Issues</label>
              <Badge variant="secondary">1</Badge>
            </div>
            <div className="issue-card">
              <CircleAlert />
              <div>
                <strong>Near-duplicate instruction</strong>
                <span>Lines 7 and 18 · save ~14 tokens</span>
              </div>
            </div>
          </div>
          <Separator />
          <div className="tool-group">
            <label>Variables</label>
            <div className="variable-pill">
              <AtSign /> customer_type <span>string</span>
            </div>
            <div className="variable-pill">
              <AtSign /> request <span>string</span>
            </div>
          </div>
        </aside>
      </div>
      <div className="editor-footer">
        <span>
          <Terminal /> XML boundaries
        </span>
        <span>
          <Check /> Synced
        </span>
        <span className="footer-spacer" />
        <span>Ln 7, Col 28</span>
        <span>UTF-8</span>
      </div>
    </div>
  )
}

function FeatureVisual({ type }: { type: Feature["visual"] }) {
  if (type === "segments") {
    return (
      <div className="mini-visual segment-visual">
        {["Personality", "Context", "Examples", "Output"].map((item, index) => (
          <div
            key={item}
            style={{ "--delay": `${index * 40}ms` } as React.CSSProperties}
          >
            <GripVertical />
            <span>{item}</span>
            <small>{[128, 242, 396, 86][index]} t</small>
          </div>
        ))}
      </div>
    )
  }

  if (type === "editor") {
    return (
      <div className="mini-visual editor-visual">
        <div>
          <MoveVertical />
          <LockKeyhole />
          <span>&lt;context&gt;</span>
          <small>242 t</small>
        </div>
        <p>
          Use the policy below to answer <mark>@request</mark>.
        </p>
        <span>&lt;/context&gt;</span>
      </div>
    )
  }

  if (type === "diagnostics") {
    return (
      <div className="mini-visual diagnostics-visual">
        <div className="diagnostic-bar">
          <span />
          <span />
        </div>
        <div className="diagnostic-row">
          <Check />
          <span>Separators valid</span>
          <small>Passed</small>
        </div>
        <div className="diagnostic-row warn">
          <CircleAlert />
          <span>Repeated rule</span>
          <small>~14 t</small>
        </div>
      </div>
    )
  }

  if (type === "portable") {
    return (
      <div className="mini-visual portable-visual">
        <div>
          <FileOutput />
          <span>prompt.md</span>
          <Check />
        </div>
        <div>
          <Braces />
          <span>project.prompt</span>
          <Check />
        </div>
        <div>
          <Copy />
          <span>Python f-string</span>
          <ArrowRight />
        </div>
      </div>
    )
  }

  return (
    <div className="mini-visual repair-visual">
      <div className="repair-top">
        <Sparkles />
        <span>Fix selected issue</span>
      </div>
      <p>Preserve intent, variables, segment names, and output requirements.</p>
      <button type="button">
        Copy fix request <Copy />
      </button>
    </div>
  )
}

function SectionIntro({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow: string
  title: string
  description: string
  align?: "left" | "center"
}) {
  return (
    <div
      className={cn(
        "section-intro",
        align === "center" && "section-intro-center"
      )}
    >
      <span className="eyebrow">
        <span /> {eyebrow}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

function LandingPage() {
  return (
    <div id="top" className="site-root">
      <Header />
      <main>
        <section className="hero page-shell">
          <div className="hero-grid-lines" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <Badge variant="outline" className="hero-badge">
            <Sparkles /> Open-source prompt development environment
          </Badge>
          <h1>
            The editor
            <br />
            <span>built for prompts.</span>
          </h1>
          <p className="hero-subtitle">
            Structure, validate, and export prompts for OpenAI, Anthropic,
            Google, and beyond—without breaking your flow.
          </p>
          <div className="hero-actions">
            <Button
              size="lg"
              onClick={() =>
                document
                  .querySelector("#product")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Explore the editor <ArrowRight />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() =>
                document
                  .querySelector("#workflow")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              See the workflow
            </Button>
          </div>
          <div className="proof-strip">
            {proofItems.map((item) => (
              <span key={item}>
                <Check /> {item}
              </span>
            ))}
          </div>
        </section>

        <section id="product" className="product-section page-shell">
          <div className="product-glow" aria-hidden="true" />
          <EditorMockup />
          <div className="product-caption">
            <span>
              <Command /> One focused workspace
            </span>
            <p>
              Structure on the left. Prompt in the center. Decisions on the
              right.
            </p>
          </div>
        </section>

        <section className="category-section ruled-section">
          <div className="page-shell category-layout">
            <span className="category-number">01 / A new category</span>
            <div className="category-copy">
              <p className="category-kicker">The missing authoring layer</p>
              <h2>
                An IDE understands code.
                <br />
                This understands <em>prompts.</em>
              </h2>
              <p>
                Text boxes make structure invisible, editing fragile, and
                quality problems late. A Prompt Development Environment turns
                prompt authoring into a visible, inspectable system—before the
                model ever sees it.
              </p>
            </div>
            <div className="category-aside">
              <div>
                <strong>01</strong>
                <span>Structure becomes visible</span>
              </div>
              <div>
                <strong>02</strong>
                <span>Cost appears while writing</span>
              </div>
              <div>
                <strong>03</strong>
                <span>Problems become actionable</span>
              </div>
            </div>
          </div>
        </section>

        <section id="workflow" className="workflow-section page-shell">
          <SectionIntro
            eyebrow="A tighter loop"
            title="Compose, inspect, export — repeat."
            description="The entire workflow stays close to the text, so improving a prompt feels as direct as improving code."
            align="center"
          />
          <div className="workflow-grid">
            {workflow.map((step, index) => {
              const Icon = step.icon
              return (
                <article className="workflow-step" key={step.number}>
                  <div className="workflow-icon">
                    <Icon />
                  </div>
                  <span className="workflow-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                  {index < workflow.length - 1 && (
                    <ArrowRight className="workflow-arrow" />
                  )}
                </article>
              )
            })}
          </div>
        </section>

        <section className="features-section ruled-section">
          <div className="page-shell">
            <SectionIntro
              eyebrow="One integrated environment"
              title="Everything a serious prompt needs."
              description="Five connected layers keep structure, source, diagnostics, portability, and repair in one coherent authoring surface."
            />
            <div className="feature-grid">
              {features.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <Card
                    key={feature.title}
                    className={cn(
                      "feature-card",
                      index === 0 && "feature-card-wide"
                    )}
                  >
                    <CardContent>
                      <div className="feature-card-head">
                        <span className="feature-icon">
                          <Icon />
                        </span>
                        <span className="feature-eyebrow">
                          {feature.eyebrow}
                        </span>
                      </div>
                      <h3>{feature.title}</h3>
                      <p>{feature.description}</p>
                      <FeatureVisual type={feature.visual} />
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        <section className="pathways-section page-shell">
          <SectionIntro
            eyebrow="One editor, two paths"
            title="For people who build with AI—and people who rely on it."
            description="The same clear structure helps a production agent stay maintainable and a repeatable work prompt stay dependable."
          />
          <div className="pathways-grid">
            <article className="path-card developer-path">
              <span className="path-number">For builders</span>
              <h3>I build AI products.</h3>
              <p>
                Keep large prompt libraries readable, provider-aware,
                reviewable, and ready to move into application code.
              </p>
              <ul>
                <li>
                  <Check /> Stable variables and output contracts
                </li>
                <li>
                  <Check /> Provider-aware role and separator presets
                </li>
                <li>
                  <Check /> Clean exports for production workflows
                </li>
              </ul>
              <div className="terminal-card">
                <div>
                  <span /> <span /> <span />
                  <small>prompt.project</small>
                </div>
                <p>
                  <b>$</b> preview support-agent
                </p>
                <p className="terminal-success">
                  ✓ 5 segments · 890 tokens · 0 issues
                </p>
                <p>
                  <b>$</b> export --format python
                </p>
                <p className="terminal-muted">→ dist/support_agent.py</p>
              </div>
            </article>
            <article className="path-card work-path">
              <span className="path-number">For expert users</span>
              <h3>I use AI for serious work.</h3>
              <p>
                Turn hard-won instructions into reusable systems without
                learning the conventions of every model by heart.
              </p>
              <ul>
                <li>
                  <Check /> Reusable shortcuts and segments
                </li>
                <li>
                  <Check /> Plain-language issues and safe fixes
                </li>
                <li>
                  <Check /> Preview exactly what gets sent
                </li>
              </ul>
              <div className="work-stack">
                <div>
                  <span>Research brief</span>
                  <small>7 segments</small>
                </div>
                <div>
                  <span>Weekly analysis</span>
                  <small>5 segments</small>
                </div>
                <div>
                  <span>Client review</span>
                  <small>9 segments</small>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section id="open-source" className="open-section ruled-section">
          <div className="page-shell open-layout">
            <div className="open-copy">
              <span className="eyebrow">
                <span /> Open foundation
              </span>
              <h2>
                Open platform.
                <br />
                <span>Portable prompts.</span>
              </h2>
              <p>
                Own the source of your prompts. Keep authoring local, preserve
                the full project, and send clean output into the runtime,
                evaluation, or observability stack you already trust.
              </p>
              <div className="open-points">
                <div>
                  <ShieldCheck />
                  <span>
                    <strong>Local-first by design</strong>
                    <small>
                      Your prompt source remains inspectable and portable.
                    </small>
                  </span>
                </div>
                <div>
                  <Blocks />
                  <span>
                    <strong>Tool-agnostic upstream layer</strong>
                    <small>
                      Author once, connect to the rest of your AI stack.
                    </small>
                  </span>
                </div>
                <div>
                  <Code2 />
                  <span>
                    <strong>Built for extension</strong>
                    <small>
                      Clear formats create room for integrations and automation.
                    </small>
                  </span>
                </div>
              </div>
            </div>
            <div className="source-window">
              <div className="source-title">
                <span>prompt.project.json</span>
                <Badge variant="secondary">portable source</Badge>
              </div>
              <pre>
                <code>
                  <span className="syntax-key">&#123;"provider"</span>:{" "}
                  <span className="syntax-value">"anthropic"</span>,{`\n`}{" "}
                  <span className="syntax-key">"separator"</span>:{" "}
                  <span className="syntax-value">"xml"</span>,{`\n`}{" "}
                  <span className="syntax-key">"segments"</span>: [{`\n`} &#123;{" "}
                  <span className="syntax-key">"name"</span>:{" "}
                  <span className="syntax-value">"context"</span>,{`\n`}{" "}
                  <span className="syntax-key">"locked"</span>:{" "}
                  <span className="syntax-bool">true</span> &#125;,{`\n`} &#123;{" "}
                  <span className="syntax-key">"name"</span>:{" "}
                  <span className="syntax-value">"input"</span>,{`\n`}{" "}
                  <span className="syntax-key">"variables"</span>: [
                  <span className="syntax-value">"request"</span>] &#125;{`\n`}{" "}
                  ]{`\n`}&#125;
                </code>
              </pre>
              <div className="source-footer">
                <span>
                  <Check /> Human-readable
                </span>
                <span>
                  <Check /> Versionable
                </span>
                <span>
                  <Check /> Exportable
                </span>
              </div>
            </div>
          </div>
          <div className="provider-marquee page-shell">
            <span className="provider-label">Recommended defaults for</span>
            <div className="provider-row">
              <span>
                <i>O</i> OpenAI
              </span>
              <span>
                <i>A</i> Anthropic
              </span>
              <span>
                <i>G</i> Google
              </span>
              <span>
                <i>M</i> Markdown
              </span>
              <span>
                <i>X</i> XML
              </span>
            </div>
          </div>
        </section>

        <section className="comparison-section page-shell">
          <SectionIntro
            eyebrow="A purpose-built workspace"
            title="More than a better text box."
            description="Prompt authoring deserves first-class structure and feedback—not another place to paste a blob of text."
            align="center"
          />
          <div
            className="comparison-table"
            role="table"
            aria-label="Prompt authoring tools comparison"
          >
            <div className="comparison-row comparison-head" role="row">
              <div role="columnheader">Capability</div>
              <div role="columnheader">Text editor</div>
              <div role="columnheader">Playground</div>
              <div role="columnheader" className="pde-column">
                Prompt PDE
              </div>
            </div>
            {comparisonRows.map((row) => (
              <div className="comparison-row" role="row" key={row[0]}>
                {row.map((cell, index) => (
                  <div
                    role="cell"
                    className={index === 3 ? "pde-column" : ""}
                    key={cell}
                  >
                    {index === 3 && <Check />} {cell}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="closing-cta ruled-section">
          <div className="page-shell closing-inner">
            <span className="cta-code">PROMPT / READY</span>
            <h2>
              Your prompts define what AI does.
              <br />
              <span>Give them an editor built for the job.</span>
            </h2>
            <p>
              Build faster. Structure correctly. See problems before the model
              does.
            </p>
            <Button
              size="lg"
              onClick={() =>
                document
                  .querySelector("#product")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Explore the environment <ArrowRight />
            </Button>
          </div>
        </section>

        <section id="faq" className="faq-section page-shell">
          <div className="faq-layout">
            <SectionIntro
              eyebrow="Frequently asked"
              title="Questions, answered."
              description="The short version of what the Prompt Development Environment is—and what it is not."
            />
            <Accordion className="faq-accordion">
              {faqs.map((faq, index) => (
                <AccordionItem key={faq.question} value={`item-${index}`}>
                  <AccordionTrigger>
                    <span className="faq-number">0{index + 1}</span>
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent>
                    <p>{faq.answer}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="page-shell footer-grid">
          <div className="footer-brand">
            <BrandMark />
            <p>The professional authoring workspace for prompts.</p>
          </div>
          <div>
            <strong>Product</strong>
            <a href="#product">Editor</a>
            <a href="#workflow">Workflow</a>
            <a href="#open-source">Open source</a>
          </div>
          <div>
            <strong>Capabilities</strong>
            <a href="#product">Segments</a>
            <a href="#product">Diagnostics</a>
            <a href="#product">Export</a>
          </div>
          <div>
            <strong>Project</strong>
            <a href="#faq">FAQ</a>
            <a href="#top">Overview</a>
            <a href="#top">Back to top</a>
          </div>
        </div>
        <div className="page-shell footer-bottom">
          <span>Prompt PDE — The Prompt Development Environment</span>
          <span>Designed for clearer instructions.</span>
        </div>
      </footer>
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider storageKey="prompt-pde-landing-theme" defaultTheme="light">
      <LandingPage />
    </ThemeProvider>
  )
}

export default App

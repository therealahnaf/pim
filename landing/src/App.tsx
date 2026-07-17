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
  Cloud,
  Code2,
  Command,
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
  Terminal,
  Variable,
  Workflow,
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

const navItems = [
  ["Product", "#product"],
  ["Features", "#features"],
  ["Specification", "#specification"],
  ["Roadmap", "#roadmap"],
  ["FAQ", "#faq"],
]

const tocItems = [
  ["00", "Overview", "#product"],
  ["01", "The workflow", "#workflow"],
  ["02", "Authoring tools", "#features"],
  ["03", "Your stack", "#integrations"],
  ["04", "Open specification", "#specification"],
  ["05", "For agents", "#agents"],
  ["06", "Why PIM", "#comparison"],
  ["07", "Get started", "#get-started"],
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
  kind: "segments" | "variables" | "lint" | "tokens" | "lock" | "portable" | "repair"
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
    copy: "Type @ to insert validated inputs without remembering placeholder syntax.",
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
  ["Prompt semantics", "Segments, variables, boundaries and roles are first-class—not just text."],
  ["Authoring first", "Built for the moment between an idea and a testable production prompt."],
  ["Provider neutral", "Keep one semantic source while adapting structure and export conventions."],
  ["Local by default", "Prompts can remain ordinary files in the directory and workflow you control."],
  ["Agent addressable", "A shared config and future CLI give humans and coding agents the same model."],
  ["Reviewable changes", "Semantic diffs can explain which instruction, variable or boundary changed."],
  ["Model-aware costs", "Token and context feedback appears while the prompt is still being written."],
  ["No lock-in", "The workspace specification is designed to travel across tools and runtimes."],
]

const faqs = [
  {
    q: "What is PIM?",
    a: "PIM is an open prompt workspace specification and a reference authoring environment. It gives prompt projects a shared vocabulary for segments, variables, comments, provider metadata, diagnostics and compiled outputs.",
  },
  {
    q: "Is PIM another prompt-management platform?",
    a: "No. PIM focuses on semantic authoring upstream of playgrounds, evaluation systems and LLMOps platforms. It is designed to feed those systems through portable files and clean exports.",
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
    q: "Can coding agents edit a PIM workspace?",
    a: "The planned config, CLI and agent protocol are intended to expose the same safe semantic operations used by the visual editor—create, inspect, compile, validate and refactor prompts without brittle string edits.",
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

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }

  const ariaLabel = label === "Copy" ? "Copy workspace config" : label

  return (
    <Button variant="ghost" size="xs" onClick={handleCopy} aria-label={ariaLabel}>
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
        <div className="window-brand"><BrandMark compact /> workspace / support-agent.pim</div>
        <div className="window-actions">
          <span>Preview</span>
          <span>Export</span>
          <span className="window-button"><Play /> Compile</span>
        </div>
      </div>
      <div className="editor-tabs">
        <span className="active"><FileCode2 /> support-agent.pim</span>
        <span><FileText /> refund-policy.md</span>
        <span className="editor-search"><Search /> Search workspace</span>
      </div>
      <div className="editor-layout">
        <div className="file-panel">
          <div className="panel-label"><span>Workspace</span><span>+</span></div>
          <div className="tree-row"><ChevronRight /><Folder /> prompts</div>
          <div className="tree-row indent active"><FileCode2 /> support-agent.pim</div>
          <div className="tree-row indent"><FileCode2 /> triage.pim</div>
          <div className="tree-row"><ChevronRight /><Folder /> context</div>
          <div className="panel-label panel-gap"><span>Segments</span><span>+</span></div>
          {[
            ["Role", "142"],
            ["Instructions", "284"],
            ["Context", "612"],
            ["Output format", "98"],
          ].map(([name, token]) => (
            <div className="segment-palette-row" key={name}>
              <GripVertical /><span>{name}</span><em>{token}</em>
            </div>
          ))}
        </div>

        <div className="code-panel">
          <div className="cache-line"><span>Cache-friendly prefix</span></div>
          <div className="code-row segment-open">
            <span className="line-no">01</span>
            <span className="fold">⌄</span>
            <span className="tag">&lt;role&gt;</span>
            <span className="segment-tools"><GripVertical /><LockKeyhole /><Badge variant="outline">142 tokens</Badge></span>
          </div>
          <div className="code-row"><span className="line-no">02</span><span /><span>You are a precise customer support specialist.</span></div>
          <div className="code-row"><span className="line-no">03</span><span /><span className="tag">&lt;/role&gt;</span></div>
          <div className="code-row blank"><span className="line-no">04</span></div>
          <div className="code-row segment-open">
            <span className="line-no">05</span><span className="fold">⌄</span><span className="tag">&lt;instructions&gt;</span>
            <span className="segment-tools"><GripVertical /><LockKeyhole /><Badge variant="outline">284 tokens</Badge></span>
          </div>
          <div className="code-row"><span className="line-no">06</span><span /><span>Answer using only the supplied policy context.</span></div>
          <div className="code-row issue"><span className="line-no">07</span><span /><span>Never invent an exception to the refund policy.</span></div>
          <div className="code-row"><span className="line-no">08</span><span /><span className="tag">&lt;/instructions&gt;</span></div>
          <div className="code-row blank"><span className="line-no">09</span></div>
          <div className="code-row segment-open variable-boundary">
            <span className="line-no">10</span><span className="fold">⌄</span><span className="tag">&lt;request&gt;</span>
            <span className="segment-tools"><GripVertical /><Badge variant="outline">63 tokens</Badge></span>
          </div>
          <div className="code-row"><span className="line-no">11</span><span /><span>Customer: <mark>@customer_message</mark></span></div>
          <div className="code-row"><span className="line-no">12</span><span /><span>Audience: <mark>@audience</mark></span></div>
          <div className="code-row"><span className="line-no">13</span><span /><span className="tag">&lt;/request&gt;</span></div>
          <div className="completion-popover">
            <div><Variable /> Variables <KeyboardHint>↵</KeyboardHint></div>
            <span className="selected"><i>V</i> audience <em>string</em></span>
            <span><i>V</i> customer_message <em>string</em></span>
            <span><i>V</i> account_tier <em>enum</em></span>
          </div>
        </div>

        <div className="inspect-panel">
          <div className="panel-label">Available context</div>
          <div className="context-number"><strong>1,398</strong><span>/ 128k tokens</span></div>
          <div className="context-bar"><i /><b /></div>
          <div className="context-legend"><span><i /> prompt 1.1%</span><span><b /> reusable 71%</span></div>
          <div className="panel-label panel-gap">Issues <Badge variant="outline">2</Badge></div>
          <div className="issue-card warning">
            <span><Sparkles /></span>
            <div><strong>Near-duplicate instruction</strong><p>Lines 7 and 19 may repeat the same constraint.</p><button>Review both locations</button></div>
          </div>
          <div className="issue-card">
            <span><Braces /></span>
            <div><strong>Estimated token count</strong><p>Tokenizer fallback is active for this model.</p></div>
          </div>
          <div className="inspect-footer"><CircleDot /> All changes saved locally</div>
        </div>
      </div>
      <div className="status-bar">
        <span><GitBranch /> main</span>
        <span><Check /> 0 errors</span>
        <span className="status-spacer" />
        <span>XML</span>
        <span>OpenAI · GPT-5</span>
        <span>Ln 11, Col 24</span>
      </div>
    </div>
  )
}

function FeatureIllustration({ kind }: { kind: (typeof features)[number]["kind"] }) {
  if (kind === "segments") {
    return (
      <div className="feature-visual visual-segments">
        {[
          ["Role", "142"],
          ["Context", "612"],
          ["Output", "98"],
        ].map(([name, count]) => <span key={name}><GripVertical />{name}<em>{count}</em></span>)}
      </div>
    )
  }
  if (kind === "variables") {
    return <div className="feature-visual visual-variables"><span>Write for <mark>@audience</mark></span><div><Variable /> audience <em>string</em></div><div><Variable /> tone <em>enum</em></div></div>
  }
  if (kind === "lint") {
    return <div className="feature-visual visual-lint"><code>&lt;instructions&gt;</code><code>Keep answers concise.</code><code className="lint-error">&lt;/instruction&gt;</code><span>Boundary name does not match</span></div>
  }
  if (kind === "tokens") {
    return <div className="feature-visual visual-tokens"><div><i style={{ width: "72%" }} /><b style={{ width: "48%" }} /></div><p><strong>4,128</strong> / 128k <span>3.2%</span></p></div>
  }
  if (kind === "lock") {
    return <div className="feature-visual visual-lock"><span><GripVertical /><LockKeyhole /> Core instructions <em>locked</em></span><p># This note stays in the project</p></div>
  }
  if (kind === "portable") {
    return <div className="feature-visual visual-portable"><span>MD</span><ArrowRight /><span className="active">PIM</span><ArrowRight /><span>XML</span><ArrowRight /><span>{"{}"}</span></div>
  }
  return <div className="feature-visual visual-repair"><span><Check /> Duplicate instruction</span><span><Check /> Unclosed boundary</span><button><Sparkles /> Copy fix request</button></div>
}

function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const configSnippet = `version: 1\nworkspace: support-prompts\ndefaults:\n  provider: neutral\n  format: markdown\nvariables:\n  audience:\n    type: string`
  const agentSnippet = `Inspect this PIM workspace. Validate every prompt,\nshow duplicate instructions and compile the changed\nfiles without modifying locked segments.`

  function goTo(id: string) {
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" })
    setMobileOpen(false)
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="topbar-brand"><BrandMark /><span className="version-pill">SPEC / 0.1</span></div>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="topbar-actions">
          <Button variant="ghost" size="sm" className="github-button"><GitBranch /> GitHub</Button>
          <Button size="sm" onClick={() => goTo("#get-started")}>Read the spec <ArrowRight /></Button>
          <Button variant="outline" size="icon-sm" className="mobile-menu" onClick={() => setMobileOpen((open) => !open)} aria-label="Toggle navigation"><Menu /></Button>
        </div>
        {mobileOpen && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {navItems.map(([label, href]) => <button key={href} onClick={() => goTo(href)}>{label}<ChevronRight /></button>)}
          </nav>
        )}
      </header>

      <div className="page-grid">
        <aside className="left-rail">
          <div className="rail-block">
            <p className="rail-title">Community</p>
            <a href="#specification"><span>Open specification</span><em>Draft</em></a>
            <a href="#roadmap"><span>Roadmap</span><em>4 phases</em></a>
            <a href="#agents"><span>Agent interface</span><em>Planned</em></a>
          </div>
          <div className="rail-block">
            <p className="rail-title">What PIM manages</p>
            <span>Prompt source</span>
            <span>Semantic segments</span>
            <span>Variables & comments</span>
            <span>Provider mappings</span>
            <span>Compiled outputs</span>
          </div>
          <div className="rail-block">
            <p className="rail-title">Project principles</p>
            <span>Local first</span>
            <span>Human readable</span>
            <span>Provider neutral</span>
            <span>Agent addressable</span>
          </div>
          <div className="rail-status"><i /><span><strong>Specification status</strong>Early design draft</span></div>
        </aside>

        <main>
          <section className="hero content-width" id="product">
            <div className="hero-frame">
              <DraftCorners />
              <div className="hero-proof"><span><CircleDot /> OPEN SPECIFICATION</span><span>Local-first workspace model</span><span>Built for humans + agents</span></div>
              <div className="hero-copy">
                <p className="eyebrow">A Prompt Development Environment</p>
                <h1><span className="highlight">The editor built</span><br /><span className="highlight">for prompts.</span></h1>
                <p className="hero-lede">Structure, validate and export prompts for OpenAI, Anthropic, Google and beyond—without breaking your writing flow.</p>
                <div className="hero-actions">
                  <Button size="lg" onClick={() => goTo("#get-started")}>Explore the specification <ArrowRight /><KeyboardHint>↵</KeyboardHint></Button>
                  <Button size="lg" variant="outline" onClick={() => goTo("#features")}><Play /> See the workspace <KeyboardHint>2:14</KeyboardHint></Button>
                </div>
                <div className="proof-line">
                  {[
                    [CircleDot, "Live tokens"],
                    [ShieldCheck, "Prompt linting"],
                    [Variable, "Variables"],
                    [Layers3, "Segments"],
                    [Zap, "Cache guidance"],
                  ].map(([Icon, label]) => <span key={label as string}>{typeof Icon !== "string" && <Icon className="proof-icon" />}{label as string}</span>)}
                </div>
              </div>
            </div>
          </section>

          <section className="product-demo content-width" aria-labelledby="demo-title">
            <div className="demo-heading"><p id="demo-title">Gain deep visibility into every prompt</p><div><span className="active" /> <span /> <span /></div></div>
            <EditorPreview />
          </section>

          <section className="workflow-section content-width" id="workflow">
            <SectionHeading copy="Turn prompt engineering into a visible, repeatable editing loop. Every action preserves the structure around your words.">
              Structure, inspect, improve — <span className="highlight-inline">repeat.</span>
            </SectionHeading>
            <div className="lifecycle-diagram">
              <div className="lifecycle-rail" />
              {lifecycleSteps.map(([num, title, copy], index) => (
                <div className="lifecycle-card" key={title} style={{ transform: `translateY(${index % 2 === 0 ? 6 : -6}px) rotate(-4deg)` }}>
                  <span>{num}</span><strong>{title}</strong><p>{copy}</p><ArrowRight />
                </div>
              ))}
            </div>
            <div className="wide-callout">
              <div><p className="eyebrow">The PIM workspace model</p><strong>One readable source for prompts, tools and agents.</strong><span>Describe semantic intent once; compile it for the destination that needs it.</span></div>
              <Button variant="outline" onClick={() => goTo("#specification")}>Explore the model <ArrowRight /></Button>
            </div>
          </section>

          <section className="features-section content-width" id="features">
            <SectionHeading copy="The writing environment understands the anatomy of a prompt, then stays out of your way.">
              All the authoring tools. <span className="highlight-inline">One integrated workspace.</span>
            </SectionHeading>
            <div className="feature-grid">
              {features.map(({ icon: Icon, title, copy, kind, className }) => (
                <article className={`feature-card ${className ?? ""}`} key={title}>
                  <div className="feature-card-copy"><Icon /><h3>{title}</h3><p>{copy}</p></div>
                  <FeatureIllustration kind={kind} />
                </article>
              ))}
            </div>
            <div className="quote-strip"><div className="avatar-stack"><span>AI</span><span>PM</span><span>DX</span></div><p><strong>Familiar like a code editor.</strong> Legible like a document. Structured like a compiler.</p><Button variant="outline">Product principles <ArrowRight /></Button></div>
          </section>

          <section className="integrations-section content-width" id="integrations">
            <SectionHeading copy="PIM is designed to sit upstream of models, playgrounds, evaluations and deployment—not replace them.">
              Works with <span className="highlight-inline">your stack.</span>
            </SectionHeading>
            <div className="stack-grid">
              <div className="stack-card full"><p>Workspace formats</p><div className="logo-row">{[".pim", "Markdown", "XML", "YAML", "JSON", "Plain text", "f-string", "Docstring"].map((x) => <span key={x}><FileCode2 />{x}</span>)}</div></div>
              <div className="stack-card"><p>Application frameworks</p><div className="logo-row compact">{["Vercel AI SDK", "LangChain", "LlamaIndex", "Semantic Kernel", "Custom runtimes", "Any Git repo"].map((x) => <span key={x}><Blocks />{x}</span>)}</div></div>
              <div className="stack-card"><p>Model providers</p><div className="logo-row compact">{["OpenAI", "Anthropic", "Google", "Mistral", "Cohere", "Local models"].map((x) => <span key={x}><Bot />{x}</span>)}</div></div>
              <div className="stack-card full integration-map"><p>Author once. Send it where the work happens.</p><div><span><Code2 /> Editors</span><i /><span><Terminal /> CLI</span><i /><span className="hub"><BrandMark compact /></span><i /><span><Bot /> Agents</span><i /><span><Cloud /> LLMOps</span></div><small>Planned adapters will remain thin: the open workspace is the source of truth.</small></div>
            </div>
          </section>

          <section className="spec-section content-width" id="specification">
            <SectionHeading copy="Prompts should remain portable assets—not opaque records trapped in one product.">
              <span className="highlight-inline">Open workspace.</span> Open specification.
            </SectionHeading>
            <div className="matrix-grid">
              <article><span className="matrix-number">00</span><HardDriveIcon /><h3>Local-first projects</h3><p>Keep human-readable prompt source beside the code, documents and context it serves.</p><div className="mini-files"><span><Folder /> prompts/</span><span><FileCode2 /> support-agent.pim</span><span><FileText /> pim.config.yaml</span></div></article>
              <article><span className="matrix-number">01</span><PackageOpen /><h3>An open semantic model</h3><p>Segments, variables, boundaries, roles and compiled targets share a stable vocabulary.</p><div className="schema-chain"><span>source</span><ArrowRight /><span>AST</span><ArrowRight /><span>target</span></div></article>
              <article><span className="matrix-number">02</span><Network /><h3>Tools can interoperate</h3><p>Editors, CLIs, agents and CI checks can operate on the same workspace contract.</p><div className="node-map"><i /><i /><i /><b>PIM</b><i /><i /></div></article>
              <article><span className="matrix-number">03</span><GitBranch /><h3>Versioned like code</h3><p>Review prompt changes in Git and evolve provider metadata without hiding assumptions.</p><div className="commit-list"><span><i /> Refine refund guardrail <em>+12 −4</em></span><span><i /> Add audience variable <em>+3</em></span></div></article>
            </div>
          </section>

          <section className="agents-section content-width" id="agents">
            <SectionHeading copy="The same operations that make prompt editing safer for people can make it safer for coding agents.">
              Made for developers, <span className="highlight-inline">legible to agents.</span>
            </SectionHeading>
            <div className="agents-grid">
              <article className="agent-main-card">
                <div className="card-topline"><div><MessageSquareCode /><span><strong>PIM workspace assistant</strong><small>Planned reference workflow</small></span></div><Badge variant="outline">Roadmap</Badge></div>
                <p>Ask an agent to inspect structure, resolve diagnostics and update a prompt through semantic operations instead of brittle text replacement.</p>
                <div className="agent-benefits"><span><ShieldCheck /><strong>Constraint aware</strong><small>Locked segments stay protected.</small></span><span><Workflow /><strong>Workspace aware</strong><small>Changes can span related prompts.</small></span><span><GitBranch /><strong>Diff aware</strong><small>Every operation remains reviewable.</small></span></div>
                <div className="terminal-window">
                  <div><span>pim / support-prompts</span><em>agent session</em></div>
                  <p><i>$</i> pim agent inspect ./prompts</p>
                  <p><Check /> 14 prompt files parsed</p>
                  <p><span className="warn-dot">!</span> 3 issues across 2 files</p>
                  <p><i>→</i> Proposed: move request-specific input after the stable prefix</p>
                  <p><i>→</i> Waiting for approval before modifying locked content</p>
                </div>
              </article>
              <div className="agent-side-stack" id="roadmap">
                {[
                  ["00", FileText, "pim.config.yaml", "Portable workspace rules for editors, CI and agents."],
                  ["01", Terminal, "PIM CLI", "Validate, compile and refactor prompts from any shell."],
                  ["02", Bot, "Agent protocol", "Expose safe semantic actions instead of raw file mutation."],
                  ["03", Blocks, "Extension model", "Add grammars, diagnostics, compilers and provider metadata."],
                ].map(([num, Icon, title, copy]) => (
                  <article key={num as string}><span>{num as string}</span>{typeof Icon !== "string" && <Icon />}<h3>{title as string}</h3><p>{copy as string}</p><ChevronRight /></article>
                ))}
              </div>
            </div>
          </section>

          <section className="governance-section content-width">
            <SectionHeading copy="Start as a single local project. Grow into review, policy and shared libraries without rewriting your prompt source.">
              Individual speed. <span className="highlight-inline">Team-scale trust.</span>
            </SectionHeading>
            <div className="governance-grid">
              <article><p className="eyebrow">Architecture</p><h3>Readable at every layer</h3><ul><li><Check /> Plain files as the durable source</li><li><Check /> Deterministic compilation</li><li><Check /> Versioned provider metadata</li><li><Check /> Escape-safe exported output</li></ul><div className="layer-diagram"><span>WORKSPACE</span><span>SEMANTIC MODEL</span><span>COMPILED TARGETS</span></div></article>
              <article><p className="eyebrow">Trust & governance</p><h3>Human control stays explicit</h3><ul><li><LockKeyhole /> Protect stable instructions</li><li><MessageSquareCode /> Preserve non-exported comments</li><li><ShieldCheck /> Explain issue confidence</li><li><GitBranch /> Review every meaningful change</li></ul><div className="approval-card"><ShieldCheck /><span><strong>Ready for review</strong><small>2 semantic changes · 0 errors</small></span><Button size="xs">Review diff</Button></div></article>
            </div>
          </section>

          <section className="comparison-section content-width" id="comparison">
            <SectionHeading copy="Chat boxes run messages. Code editors edit text. LLMOps platforms manage execution. PIM specializes in how prompts are authored.">
              Why use <span className="highlight-inline">PIM?</span>
            </SectionHeading>
            <div className="comparison-table" role="table" aria-label="Why PIM is different">
              <div className="comparison-header" role="row"><span role="columnheader">The PIM difference</span><span role="columnheader">What it changes</span></div>
              {comparisonRows.map(([label, copy]) => <div className="comparison-row" role="row" key={label}><strong role="cell">{label}</strong><p role="cell">{copy}</p></div>)}
            </div>
          </section>

          <section className="get-started-section content-width" id="get-started">
            <div className="get-started-heading">
              <div><p className="eyebrow">Start with an ordinary directory</p><h2><span className="highlight-inline">Give prompts a home</span><br />your tools can understand.</h2></div>
              <div><Button size="lg">Read the draft spec <ArrowRight /></Button><Button size="lg" variant="outline"><GitBranch /> Follow on GitHub</Button></div>
            </div>
            <div className="starter-panel">
              <div className="starter-tabs"><span className="active"><FileText /> Workspace config</span><span><Bot /> Agent request</span><span><Command /> CLI vision</span></div>
              <div className="starter-content">
                <div className="config-tree">
                  <p>pim-workspace/</p><span><Folder /> prompts</span><span className="indent"><FileCode2 /> support-agent.pim</span><span className="indent"><FileCode2 /> triage.pim</span><span><Folder /> context</span><span className="indent"><FileText /> refund-policy.md</span><span><FileText /> pim.config.yaml</span>
                </div>
                <div className="code-snippets">
                  <div className="code-snippet"><div><span>pim.config.yaml</span><CopyButton text={configSnippet} /></div><pre>{configSnippet}</pre></div>
                  <div className="code-snippet agent-prompt"><div><span>Ask your coding agent</span><CopyButton text={agentSnippet} label="Copy request" /></div><pre>{agentSnippet}</pre></div>
                </div>
              </div>
            </div>
          </section>

          <section className="faq-section content-width" id="faq">
            <div><p className="eyebrow">Questions & answers</p><h2>Built in the open,<br />explained clearly.</h2></div>
            <Accordion defaultValue={["faq-0"]}>
              {faqs.map(({ q, a }, index) => (
                <AccordionItem value={`faq-${index}`} key={q}>
                  <AccordionTrigger>{q}</AccordionTrigger>
                  <AccordionContent><p>{a}</p></AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <footer className="footer content-width">
            <div className="footer-social"><BrandMark /><p>An open prompt workspace specification for people, editors and agents.</p><div><Button variant="outline" size="icon-sm" aria-label="GitHub"><GitBranch /></Button><Button variant="outline" size="icon-sm" aria-label="Community"><MessageSquareCode /></Button><Button variant="outline" size="icon-sm" aria-label="Documentation"><FileText /></Button></div></div>
            <div className="footer-links">
              <div><strong>Product</strong><a href="#features">Features</a><a href="#workflow">Workflow</a><a href="#comparison">Why PIM</a><a href="#get-started">Get started</a></div>
              <div><strong>Specification</strong><a href="#specification">Workspace model</a><a href="#agents">Agent interface</a><a href="#roadmap">Roadmap</a><a href="#faq">FAQ</a></div>
              <div><strong>Use cases</strong><span>AI applications</span><span>Prompt specialists</span><span>Knowledge work</span><span>Teams & agencies</span></div>
              <div><strong>Principles</strong><span>Open</span><span>Local first</span><span>Provider neutral</span><span>Human controlled</span></div>
            </div>
            <div className="footer-bottom"><span>© 2026 PIM contributors</span><span>Early specification draft · Claims marked as roadmap are not yet implemented.</span><a href="#product">Back to top ↑</a></div>
          </footer>
        </main>

        <aside className="right-rail">
          <p className="rail-title">On this page</p>
          <nav>{tocItems.map(([num, label, href]) => <a href={href} key={href}><span>{num}</span>{label}</a>)}</nav>
          <div className="right-rail-bottom"><p>Write prompts like they matter.</p><span>Structure · validate · compile</span><Button size="sm" onClick={() => goTo("#get-started")}>Get started <ArrowRight /></Button></div>
        </aside>
      </div>
    </div>
  )
}

function HardDriveIcon() {
  return <span className="hard-drive-icon"><span /><span /><i /></span>
}

export default App

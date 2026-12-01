<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-header-dark.svg">
  <img src="docs/assets/readme-header-light.svg" width="460" height="108" alt="Neo4j Contributions">
</picture>

**Upstream-Oriented Neo4j Database Engine Contributions & Graph Traversal Research**

*PPBFS shortest-path acceleration, Cypher planner correctness fixes, and isolated same-SHA engine benchmarks.*

[![Neo4j Upstream](https://img.shields.io/badge/Upstream-neo4j%2Fneo4j-018bff?logo=neo4j&logoColor=white)](https://github.com/neo4j/neo4j)
[![Java & Scala](https://img.shields.io/badge/Engine-Java%20%26%20Scala-ED8B00)](docs/WORKFLOW.md)
[![Landed in 2026.10](https://img.shields.io/badge/Neo4j%202026.10-2%20Landed-2ea44f)](#contributions)
[![Open Upstream PRs](https://img.shields.io/badge/Upstream%20PRs-3%20Open-0969da)](#contributions)
[![Open Issues](https://img.shields.io/badge/Research%20Proposals-2%20Issues-8250df)](#contributions)

<p>
  <a href="#impact-overview"><strong>Impact</strong></a> &nbsp;&middot;&nbsp;
  <a href="#contributions"><strong>Contributions</strong></a> &nbsp;&middot;&nbsp;
  <a href="#active-research-labs"><strong>Research Labs</strong></a> &nbsp;&middot;&nbsp;
  <a href="#methodology--branch-isolation"><strong>Methodology</strong></a> &nbsp;&middot;&nbsp;
  <a href="docs/benchmarks/ppbfs-benchmark-suite.md"><strong>Benchmarks</strong></a> &nbsp;&middot;&nbsp;
  <a href="docs/WORKFLOW.md"><strong>Workflow</strong></a>
</p>

</div>

---

## Overview

This repository is my personal fork of [Neo4j](https://github.com/neo4j/neo4j), focused on **database-engine performance and Cypher planner correctness** — specifically `StatefulShortestPath` (PPBFS), shortest-path specialization (`FindShortestPaths`), runtime fallback planning, and query-planner edge cases.

To keep every upstream pull request clean and independently reviewable:
- **Portfolio documentation** lives on this default branch (`portfolio/contributions`) and is **never** mixed into upstream PRs.
- **Production candidates** live on isolated `contrib/*` and `fix/*` branches rooted directly on exact upstream SHAs.
- **Instrumentation, prototypes, and benchmark harnesses** stay separated on `research/*` branches.

---

## Impact Overview

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/impact-overview-dark.svg">
    <img src="docs/assets/impact-overview-light.svg" alt="Validated Neo4j engine speedups and correctness pull requests" width="100%">
  </picture>
</p>

---

## Contributions

Every item links to its full technical case study, isolated branch, and live upstream issue or pull request on `neo4j/neo4j`:

| Contribution | Area | Upstream Status | Validated Impact | Links |
| :--- | :--- | :---: | :--- | :--- |
| **[Execution model fix for unsupported runtime fallback](docs/contributions/community-pipelined-fallback-execution-model.md)** | Cypher planner / fallback | **Merged (`2026.10`)** | Community pipelined fallback **~8.4 s → ~0.4 s** (~21× faster); matches slotted plan | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/investigate/13937) · [PR #13972](https://github.com/neo4j/neo4j/pull/13972) |
| **[SSP → FSP specialization for simple QPP node groups](docs/contributions/p10-shortest-path-specialization.md)** | Shortest path (`P10`) | **Adopted (`2026.10`)** | **Up to 5.49×** (tree b4/d6), **6.47×** stacked SSP→FSP; existing FSP unchanged (`1.00×`) | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/contrib/ssp-to-fsp-node-groups) · [PR #13970](https://github.com/neo4j/neo4j/pull/13970) |
| **[Repeated nested `COUNT` evaluation in optional matches](docs/contributions/13924-optional-count-hoist.md)** | Cypher planner / `OPTIONAL MATCH` | **PR Open** | **3,978 → 18** nested `COUNT` evaluations by plan construction; 17/17 new regression tests | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/fix/13924-optional-count-hoist) · [PR #13973](https://github.com/neo4j/neo4j/pull/13973) |
| **[Overflow for large range cardinalities](https://github.com/neo4j/neo4j/pull/13978)** | Cypher runtime / ranges | **PR Open** | `size(range(0, 2^31−1))` fixed **`0 → 2^31`**; eliminates truncated property prefixes | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/fix/13957-isolated) · [PR #13978](https://github.com/neo4j/neo4j/pull/13978) |
| **[Eagerization for `keys()` property reads](https://github.com/neo4j/neo4j/pull/13979)** | Cypher planner / Eager | **PR Open** | Materialized `keys()` fixed **3 rows → `{0,0,2,2}`** on slotted & pipelined; 506+7 tests | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/fix/13942) · [PR #13979](https://github.com/neo4j/neo4j/pull/13979) |
| **[PPBFS WALK post-saturation bookkeeping](docs/contributions/ppbfs-walk-post-saturation-bookkeeping.md)** | `StatefulShortestPath` / PPBFS | **Proposed** | **6–7×** web graph, **93.5–96.8%** post-sat work cut; LJ `LIMIT 75` **`>90 s → 52 ms`** | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/contrib/ppbfs-walk-post-saturation-bookkeeping) · [Issue #13968](https://github.com/neo4j/neo4j/issues/13968) |
| **[Direct PPBFS product-state lookup](docs/contributions/ppbfs-direct-state-index.md)** | `StatefulShortestPath` / PPBFS | **Proposed** | **4.37×** PA deep, **5.29×** CA deep (disclosed +1 MiB memory gate shift) | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/contrib/ppbfs-direct-state-index) · [Issue #13966](https://github.com/neo4j/neo4j/issues/13966) |
| **[Deferred PPBFS product-state indexing](docs/contributions/ppbfs-deferred-state-index.md)** | `StatefulShortestPath` / PPBFS | **Proposed** | **4.37×** PA d250+, **4.10×** CA d250+, Hetionet ~1.0× (+2 MiB gate shift) | [branch](https://github.com/iancuuandrei/neo4j-contributions/tree/contrib/ppbfs-deferred-state-index) · [Issue #13966](https://github.com/neo4j/neo4j/issues/13966) |
| **[PPBFS frontier work selection](docs/contributions/ppbfs-frontier-work-selection.md)** | `StatefulShortestPath` / PPBFS | **Planned** | Frontier scheduling investigation under `research/ppbfs-lab` | [research](https://github.com/iancuuandrei/neo4j-contributions/tree/research/ppbfs-lab) |
| **[PPBFS transition dispatch](docs/contributions/ppbfs-transition-dispatch.md)** | `StatefulShortestPath` / PPBFS | **Planned** | NFA transition dispatch investigation under `research/ppbfs-lab` | [research](https://github.com/iancuuandrei/neo4j-contributions/tree/research/ppbfs-lab) |

Machine-readable metadata for all contributions lives in [`docs/contributions/index.json`](docs/contributions/index.json).

---

## Active Research Labs

| Lab | Scope | Status |
| :--- | :--- | :--- |
| **[StatefulShortestPath / PPBFS Lab](docs/research/ppbfs-lab.md)** | Shared lab for source analysis, JFR/counter instrumentation, real-graph workloads (LiveJournal, Skitter, Web, Hetionet), controlled complexity tests, and isolated candidate designs. | Active |
| **[Cyclic Pattern Execution](docs/research/cyclic-pattern-execution.md)** | Investigation into cyclic graph pattern execution bottlenecks. | Planned |
| **[Path Cardinality](docs/research/path-cardinality.md)** | Investigation into path cardinality estimation and planning sensitivity. | Planned |
| **[Graph Data Science Fork](https://github.com/iancuuandrei/graph-data-science)** | Maintained as a separate fork tracking `neo4j/graph-data-science`. | Separate Repo |

---

## Methodology & Branch Isolation

Every performance measurement compares **one exact upstream SHA** against **that exact same SHA plus one isolated patch** on fresh JVMs. Claims progress strictly from *source-confirmed* → *experimental* → *systematically validated*, and regressions, memory trade-offs, and negative results are explicitly retained.

```mermaid
flowchart LR
    U["upstream/neo4j<br/>Pinned Baseline SHA"] --> R["research/*<br/>Instrumentation & Benchmarks"]
    U --> C["contrib/* · fix/*<br/>1 Clean Isolated Patch"]
    R -.->|"validated design"| C
    C --> PR["neo4j/neo4j<br/>Upstream PR / Issue"]
    P["portfolio/contributions<br/>Public Docs & Case Studies (Never Upstreamed)"]
```

- **Benchmark methodology:** [`docs/benchmarks/ppbfs-benchmark-suite.md`](docs/benchmarks/ppbfs-benchmark-suite.md)
- **Fork & sync workflow:** [`docs/WORKFLOW.md`](docs/WORKFLOW.md)

---

## Upstream and Attribution

Neo4j is developed by Neo4j and its contributors. Most source files in this fork are upstream Neo4j code; only explicitly identified personal branches, commits, and portfolio documentation under `docs/` represent my work. All upstream licenses and attributions remain authoritative, and the baseline's [upstream project README](docs/upstream/README.asciidoc) is preserved unchanged for reference.

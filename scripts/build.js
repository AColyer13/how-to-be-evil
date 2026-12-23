#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const WIKI = path.join(ROOT, "research", "wiki");
const SITE_SRC = path.join(ROOT, "site");
const OUT = path.join(ROOT, "_site");

const TYPE_DIRS = [
  { dir: "cases", type: "case", routePrefix: "#/cases/" },
  { dir: "theories", type: "theory", routePrefix: "#/theories/" },
  { dir: "today", type: "today", routePrefix: "#/today/" },
  { dir: "philosophy", type: "philosophy", routePrefix: "#/philosophy/" },
  { dir: "defense", type: "defense", routePrefix: "#/defense/" },
  { dir: "sources", type: "source", routePrefix: "#/sources/" },
  { dir: "entities", type: "entity", routePrefix: "#/entities/" },
  { dir: "syntheses", type: "synthesis", routePrefix: "#/syntheses/" },
];

const READING_TYPES = {
  case: true,
  theory: true,
  today: true,
  philosophy: true,
  defense: true,
};

const SITE_ASSETS = ["index.html", "404.html", "assets/site.css", "assets/site.js"];

const SECTION_PATHS = [
  {
    id: "history",
    title: "Throughout history",
    blurb:
      "Documented frauds, propaganda campaigns, cults, con artists, abusive regimes, and institutional deception. Each page says what was done, who was harmed, and how it was exposed.",
    type: "case",
  },
  {
    id: "theories",
    title: "Theories that explain it",
    blurb:
      "Psychology of persuasion, dark personality traits, totalism, and propaganda analysis. Theories are labeled as theories, not as proven recipes.",
    type: "theory",
  },
  {
    id: "today",
    title: "How trickery works today",
    blurb:
      "Scams, disinformation, dark patterns, algorithmic amplification, deepfakes, and romance or investment fraud, with documented public records.",
    type: "today",
  },
  {
    id: "philosophy",
    title: "Dangerous philosophy",
    blurb:
      "Ideas and thinkers used to justify domination or manipulation, set beside the critiques of those ideas.",
    type: "philosophy",
  },
  {
    id: "defense",
    title: "Recognition and defense",
    blurb:
      "How a reader can spot the pattern, slow down, check a claim, and get help. Written for the person being targeted and for the public.",
    type: "defense",
  },
];

function fail(message) {
  console.error("build failed: " + message);
  process.exit(1);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function rmDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) rmDir(full);
    else fs.unlinkSync(full);
  }
  fs.rmdirSync(dir);
}

function listMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(function (name) {
      return name.endsWith(".md");
    })
    .sort();
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function stripMarkdown(text, slugMap) {
  return String(text)
    .replace(/\[\[([^\]]+)\]\]/g, function (_, slug) {
      return slugMap && slugMap[slug] ? slugMap[slug].title : slug;
    })
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseIndexSummaries(markdown) {
  const summaries = {};
  const lineRe = /^- \[\[([^\]]+)\]\]\s+[—-]\s+(.+)$/;
  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(lineRe);
    if (match) summaries[match[1]] = match[2].trim();
  }
  return summaries;
}

function extractStatus(markdown) {
  const live = markdown.match(/^Live status:\s*(.+)$/m);
  if (live) return live[1].trim();
  return "";
}

function shortStatus(status) {
  const value = String(status || "").toUpperCase();
  if (value.indexOf("CONTESTED") !== -1) return "CONTESTED";
  if (value.indexOf("ALLEGATION") !== -1) return "ALLEGATION";
  if (value.indexOf("THEORY") !== -1) return "THEORY";
  if (value.indexOf("DOCUMENTED") !== -1) return "DOCUMENTED";
  if (value.indexOf("MIXED") !== -1) return "MIXED";
  return String(status || "").split(/[.,]/)[0].trim();
}

function extractTitle(markdown, fallback) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback;
}

function collectWikiLinks(markdown) {
  const links = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let match;
  while ((match = re.exec(markdown))) {
    if (!links.includes(match[1])) links.push(match[1]);
  }
  return links;
}

function renderInline(text, slugMap) {
  const codes = [];
  let work = String(text).replace(/`([^`]+)`/g, function (_, code) {
    codes.push(code);
    return "\u0000CODE" + (codes.length - 1) + "\u0000";
  });

  work = escapeHtml(work);

  work = work.replace(/\[\[([^\]]+)\]\]/g, function (_, slug) {
    const target = slugMap[slug];
    if (!target) {
      return '<span class="unresolved">[[' + escapeHtml(slug) + "]]</span>";
    }
    return (
      '<a class="wiki-link" href="' +
      escapeHtml(target.route) +
      '">' +
      escapeHtml(target.title) +
      "</a>"
    );
  });

  work = work.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, function (_, label, href) {
    return '<a href="' + href + '" rel="noopener noreferrer">' + label + "</a>";
  });

  work = work.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, function (_, lead, url) {
    const clean = url.replace(/[),.;]+$/, "");
    const trail = url.slice(clean.length);
    return lead + '<a href="' + clean + '" rel="noopener noreferrer">' + clean + "</a>" + trail;
  });

  work = work.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  work = work.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");

  work = work.replace(/\u0000CODE(\d+)\u0000/g, function (_, index) {
    return "<code>" + escapeHtml(codes[Number(index)]) + "</code>";
  });

  return work;
}

function isTableDivider(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line) {
  let row = line.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|")) row = row.slice(0, -1);
  return row.split("|").map(function (cell) {
    return cell.trim();
  });
}

function renderMarkdown(markdown, slugMap) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let i = 0;
  const usedIds = {};

  function uniqueId(base) {
    let id = base || "section";
    let n = 2;
    while (usedIds[id]) {
      id = base + "-" + n;
      n += 1;
    }
    usedIds[id] = true;
    return id;
  }

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = uniqueId(slugifyHeading(stripMarkdown(text)));
      html.push(
        "<h" + level + ' id="' + id + '">' + renderInline(text, slugMap) + "</h" + level + ">"
      );
      i += 1;
      continue;
    }

    if (/^\s*---+\s*$/.test(line) || /^\s*\*\*\*+\s*$/.test(line)) {
      html.push("<hr>");
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      html.push("<blockquote><p>" + renderInline(quote.join(" "), slugMap) + "</p></blockquote>");
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      let table = '<div class="table-wrap"><table><thead><tr>';
      headers.forEach(function (cell) {
        table += "<th>" + renderInline(cell, slugMap) + "</th>";
      });
      table += "</tr></thead><tbody>";
      rows.forEach(function (row) {
        table += "<tr>";
        headers.forEach(function (_, idx) {
          table += "<td>" + renderInline(row[idx] || "", slugMap) + "</td>";
        });
        table += "</tr>";
      });
      table += "</tbody></table></div>";
      html.push(table);
      continue;
    }

    const ul = line.match(/^\s*[-*]\s+(.+)$/);
    const ol = line.match(/^\s*\d+\.\s+(.+)$/);
    if (ul || ol) {
      const ordered = Boolean(ol);
      const items = [];
      while (i < lines.length) {
        const item = ordered
          ? lines[i].match(/^\s*\d+\.\s+(.+)$/)
          : lines[i].match(/^\s*[-*]\s+(.+)$/);
        if (!item) break;
        items.push(item[1]);
        i += 1;
      }
      const tag = ordered ? "ol" : "ul";
      html.push(
        "<" +
          tag +
          ">" +
          items
            .map(function (item) {
              return "<li>" + renderInline(item, slugMap) + "</li>";
            })
            .join("") +
          "</" +
          tag +
          ">"
      );
      continue;
    }

    const para = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*---+\s*$/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1]))
    ) {
      para.push(lines[i]);
      i += 1;
    }
    html.push("<p>" + renderInline(para.join(" "), slugMap) + "</p>");
  }

  return html.join("\n");
}

function collectSection(markdown, headingTest) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const collected = [];
  let active = false;
  for (let i = 0; i < lines.length; i += 1) {
    const heading = lines[i].match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      if (active && heading[1].length <= 2) break;
      active = headingTest(heading[2]);
      continue;
    }
    if (active) collected.push(lines[i]);
  }
  return collected.join("\n").trim();
}

function clipText(text, max, slugMap) {
  const clean = stripMarkdown(text, slugMap);
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

function firstParagraph(text) {
  return String(text || "")
    .split(/\n{2,}/)
    .map(function (block) {
      return block.trim();
    })
    .filter(Boolean)[0] || "";
}

function stripReadingSections(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const kept = [];
  let skipping = false;
  lines.forEach(function (line) {
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const title = heading[2].trim();
      skipping =
        heading[1].length === 2 &&
        /^(the principle|the mechanism|the historical \/ real-world case|the defense)$/i.test(title);
    }
    if (!skipping) kept.push(line);
  });
  return kept.join("\n").trim();
}

function buildReadingFrame(page, slugMap) {
  const principle = collectSection(page.markdown, function (title) {
    return /^the principle$/i.test(title);
  });
  const mechanism = collectSection(page.markdown, function (title) {
    return /^the mechanism$/i.test(title);
  });
  const caseStudy = collectSection(page.markdown, function (title) {
    return /^the historical \/ real-world case$/i.test(title);
  });
  const defense = collectSection(page.markdown, function (title) {
    return /^the defense$/i.test(title);
  });
  if (!principle || !mechanism || !caseStudy || !defense) {
    fail(page.rel + " is missing one of the four reading headings");
  }
  return {
    principle: clipText(firstParagraph(principle), 900, slugMap),
    mechanism: clipText(firstParagraph(mechanism), 900, slugMap),
    caseStudy: clipText(firstParagraph(caseStudy), 900, slugMap),
    defense: clipText(firstParagraph(defense), 900, slugMap),
  };
}

function copyFile(from, to) {
  ensureDir(path.dirname(to));
  fs.copyFileSync(from, to);
}

function discoverPages() {
  const pages = [
    { rel: "research/research-brief.md", type: "brief", slug: "research-brief", route: "#/brief" },
    { rel: "research/wiki/index.md", type: "index", slug: "index", route: "#/index" },
    { rel: "research/wiki/log.md", type: "log", slug: "log", route: "#/log" },
  ];

  TYPE_DIRS.forEach(function (spec) {
    const dir = path.join(WIKI, spec.dir);
    listMarkdown(dir).forEach(function (name) {
      const slug = name.replace(/\.md$/, "");
      pages.push({
        rel: "research/wiki/" + spec.dir + "/" + name,
        type: spec.type,
        slug: slug,
        route: spec.routePrefix + slug,
      });
    });
  });

  return pages;
}

function build() {
  const allowlist = discoverPages();
  const slugs = {};
  allowlist.forEach(function (entry) {
    if (slugs[entry.slug]) fail("duplicate slug: " + entry.slug);
    slugs[entry.slug] = true;
    const full = path.join(ROOT, entry.rel);
    if (!fs.existsSync(full)) fail("missing file: " + entry.rel);
  });

  SITE_ASSETS.forEach(function (rel) {
    const full = path.join(SITE_SRC, rel);
    if (!fs.existsSync(full)) fail("site asset missing: site/" + rel);
  });

  rmDir(OUT);
  ensureDir(OUT);
  ensureDir(path.join(OUT, "assets"));
  ensureDir(path.join(OUT, "data"));

  const rawPages = allowlist.map(function (entry) {
    const markdown = fs.readFileSync(path.join(ROOT, entry.rel), "utf8");
    return {
      rel: entry.rel,
      type: entry.type,
      slug: entry.slug,
      route: entry.route,
      markdown: markdown,
      title: extractTitle(markdown, entry.slug),
      status: extractStatus(markdown),
      links: collectWikiLinks(markdown),
    };
  });

  const indexPage = rawPages.find(function (page) {
    return page.slug === "index";
  });
  if (!indexPage) fail("wiki index missing");
  const summaries = parseIndexSummaries(indexPage.markdown);

  const slugMap = {};
  rawPages.forEach(function (page) {
    slugMap[page.slug] = { route: page.route, title: page.title, type: page.type };
  });

  const unresolved = [];
  rawPages.forEach(function (page) {
    page.links.forEach(function (slug) {
      if (!slugMap[slug]) unresolved.push(page.slug + " -> " + slug);
    });
  });
  if (unresolved.length) fail("unresolved wiki links: " + unresolved.join(", "));

  const pages = rawPages.map(function (page) {
    const summary = stripMarkdown(
      summaries[page.slug] || clipText(page.markdown.split("\n").slice(1).join(" "), 220, slugMap),
      slugMap
    );
    const compiled = {
      rel: page.rel,
      type: page.type,
      slug: page.slug,
      route: page.route,
      title: page.title,
      status: page.status,
      summary: summary,
      links: page.links,
      markdown: page.markdown,
      html: renderMarkdown(page.markdown, slugMap),
      htmlRest: READING_TYPES[page.type]
        ? renderMarkdown(stripReadingSections(page.markdown), slugMap)
        : "",
      text: stripMarkdown(page.markdown, slugMap),
    };
    if (READING_TYPES[page.type]) compiled.reading = buildReadingFrame(page, slugMap);
    return compiled;
  });

  const pagesBySlug = {};
  pages.forEach(function (page) {
    pagesBySlug[page.slug] = page;
  });

  function countType(type) {
    return pages.filter(function (page) {
      return page.type === type;
    }).length;
  }

  const publicPages = pages.map(function (page) {
    return {
      type: page.type,
      slug: page.slug,
      route: page.route,
      title: page.title,
      status: page.status,
      statusShort: shortStatus(page.status),
      summary: page.summary,
      links: page.links,
      html: page.html,
      htmlRest: page.htmlRest || "",
      text: page.text,
      reading: page.reading || null,
    };
  });

  const library = {
    title: "How to Be Evil",
    generatedFrom: "research/",
    counts: {
      cases: countType("case"),
      theories: countType("theory"),
      today: countType("today"),
      philosophy: countType("philosophy"),
      defense: countType("defense"),
      sources: countType("source"),
      entities: countType("entity"),
      syntheses: countType("synthesis"),
      pages: pages.length,
    },
    paths: SECTION_PATHS.map(function (pathDef) {
      return {
        id: pathDef.id,
        title: pathDef.title,
        blurb: pathDef.blurb,
        items: pages
          .filter(function (page) {
            return page.type === pathDef.type;
          })
          .map(function (page) {
            return {
              slug: page.slug,
              title: page.title,
              route: page.route,
              type: page.type,
              summary: page.summary,
              status: page.status,
            };
          }),
      };
    }),
    pages: publicPages,
  };

  if (library.counts.cases < 12) fail("expected at least 12 case pages");
  if (library.counts.theories < 11) fail("expected at least 11 theory pages");
  if (library.counts.today < 7) fail("expected at least 7 today pages");
  if (library.counts.philosophy < 9) fail("expected at least 9 philosophy pages");
  if (library.counts.defense < 7) fail("expected at least 7 defense pages");
  ["half-truths", "how-not-to-be-manipulated", "evil-for-a-good-cause"].forEach(function (slug) {
    if (!pagesBySlug[slug]) fail("missing required page: " + slug);
  });
  if (library.counts.sources < 12) fail("expected at least 12 source pages");

  fs.writeFileSync(path.join(OUT, "data", "library.json"), JSON.stringify(library));
  fs.writeFileSync(path.join(OUT, ".nojekyll"), "");

  SITE_ASSETS.forEach(function (rel) {
    copyFile(path.join(SITE_SRC, rel), path.join(OUT, rel));
  });

  const indexHtml = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
  if (!indexHtml.includes('href="./assets/site.css"')) fail("index.html is missing relative stylesheet path");
  if (!indexHtml.includes('src="./assets/site.js"')) fail("index.html is missing relative script path");
  if (/href="\//.test(indexHtml) || /src="\//.test(indexHtml)) {
    fail("index.html contains a root-absolute asset path");
  }

  console.log(
    "built _site with " +
      library.counts.pages +
      " pages (" +
      library.counts.cases +
      " cases, " +
      library.counts.theories +
      " theories, " +
      library.counts.today +
      " today, " +
      library.counts.philosophy +
      " philosophy, " +
      library.counts.defense +
      " defense, " +
      library.counts.sources +
      " sources)"
  );
}

build();

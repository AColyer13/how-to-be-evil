#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "_site");

function fail(message) {
  console.error("check failed: " + message);
  process.exit(1);
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

const build = spawnSync(process.execPath, [path.join(ROOT, "scripts", "build.js")], {
  cwd: ROOT,
  encoding: "utf8",
});
if (build.status !== 0) {
  process.stderr.write(build.stdout || "");
  process.stderr.write(build.stderr || "");
  fail("build.js exited " + build.status);
}
process.stdout.write(build.stdout || "");

const required = [
  "_site/index.html",
  "_site/404.html",
  "_site/.nojekyll",
  "_site/assets/site.css",
  "_site/assets/site.js",
  "_site/data/library.json",
];
required.forEach(function (rel) {
  if (!fs.existsSync(path.join(ROOT, rel))) fail("missing " + rel);
});

const indexHtml = read("_site/index.html");
const siteJs = read("_site/assets/site.js");
const siteCss = read("_site/assets/site.css");
const library = JSON.parse(read("_site/data/library.json"));

if (!indexHtml.includes("How to Be Evil")) fail("home shell is missing the site title");
if (!indexHtml.includes('href="./assets/site.css"')) fail("stylesheet path is not relative");
if (!indexHtml.includes('src="./assets/site.js"')) fail("script path is not relative");
if (/https?:\/\/fonts\./i.test(indexHtml + siteCss + siteJs)) fail("third-party font URL found");
if (/google-analytics|googletagmanager|gtag\(|facebook\.net|hotjar/i.test(indexHtml + siteJs)) {
  fail("analytics or tracking snippet found");
}
if (/<script[^>]+src=["']https?:/i.test(indexHtml)) fail("third-party script found");
if (!siteJs.includes("Exposure, not instruction") && !indexHtml.includes("Exposure, not instruction")) {
  fail("exposure framing missing from the shell");
}
if (!siteJs.includes("what evil people have done and are doing")) {
  fail("home page purpose sentence missing");
}
if (!siteJs.includes("https://acolyer13.github.io/power-dynamics/")) {
  fail("Architecture of Influence cross-link missing");
}

const counts = library.counts;
if (counts.cases < 12) fail("too few cases");
if (counts.theories < 11) fail("too few theories");
if (counts.today < 7) fail("too few today pages");
if (counts.philosophy < 9) fail("too few philosophy pages");
if (counts.defense < 7) fail("too few defense pages");
["half-truths", "how-not-to-be-manipulated", "evil-for-a-good-cause"].forEach(function (slug) {
  if (!library.pages.some(function (page) { return page.slug === slug; })) {
    fail("missing required page: " + slug);
  }
});
if (counts.sources < 12) fail("too few sources");

const readingTypes = { case: 1, theory: 1, today: 1, philosophy: 1, defense: 1 };
const banned = [
  /step-by-step (guide|playbook|instructions)/i,
  /how to (scam|con|defraud|brainwash) (someone|people|a person)/i,
  /follow these steps to (manipulate|scam|trick)/i,
  /here is a script you can use/i,
];

library.pages.forEach(function (page) {
  if (readingTypes[page.type]) {
    if (!page.reading) fail(page.slug + " is missing a reading frame");
    ["principle", "mechanism", "caseStudy", "defense"].forEach(function (key) {
      if (!page.reading[key] || page.reading[key].length < 40) {
        fail(page.slug + " has a thin " + key + " section");
      }
    });
    if (!/## The Defense/.test(
      fs.readFileSync(
        path.join(
          ROOT,
          "research/wiki",
          page.type === "case"
            ? "cases"
            : page.type === "theory"
              ? "theories"
              : page.type,
          page.slug + ".md"
        ),
        "utf8"
      )
    )) {
      fail(page.slug + " is missing The Defense heading");
    }
    if (!page.status) fail(page.slug + " is missing Live status");
  }
  banned.forEach(function (pattern) {
    if (pattern.test(page.text)) fail(page.slug + " contains instructional phrasing: " + pattern);
  });
  if (page.type === "source" && !/https?:\/\//.test(page.text) && !/Public record|Named work/.test(page.text)) {
    fail(page.slug + " source page does not name a locator");
  }
});

const wikiFiles = walk(path.join(ROOT, "research"), []).filter(function (file) {
  return file.endsWith(".md");
});
wikiFiles.forEach(function (file) {
  const text = fs.readFileSync(file, "utf8");
  banned.forEach(function (pattern) {
    if (pattern.test(text)) fail(path.relative(ROOT, file) + " contains instructional phrasing");
  });
});

const builtFiles = walk(OUT, []);
builtFiles.forEach(function (file) {
  if (!/\.(html|css|js|json)$/.test(file)) return;
  const text = fs.readFileSync(file, "utf8");
  if (/<script[^>]+src=["']https?:/i.test(text)) fail("built file loads a remote script: " + file);
  if (/fonts\.googleapis|fonts\.gstatic/i.test(text)) fail("built file loads a remote font: " + file);
});

console.log(
  "check passed: " +
    counts.pages +
    " pages, " +
    counts.cases +
    " cases, " +
    counts.defense +
    " defense pages"
);

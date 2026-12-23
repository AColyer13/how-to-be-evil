(function () {
  "use strict";

  var state = {
    library: null,
    pagesBySlug: {},
    pagesByRoute: {},
    theme: "light",
  };

  var main = document.getElementById("main");
  var searchInput = document.getElementById("search-input");
  var themeToggle = document.getElementById("theme-toggle");
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    themeToggle.textContent = state.theme === "dark" ? "Light" : "Dark";
    themeToggle.setAttribute("aria-pressed", state.theme === "dark" ? "true" : "false");
    try {
      localStorage.setItem("htbe-theme", state.theme);
    } catch (err) {
      /* private mode */
    }
  }

  function initTheme() {
    var saved = null;
    try {
      saved = localStorage.getItem("htbe-theme");
    } catch (err) {
      saved = null;
    }
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      return;
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
      return;
    }
    setTheme("light");
  }

  function parseHash() {
    var raw = location.hash.replace(/^#/, "") || "/";
    var query = "";
    var qIndex = raw.indexOf("?");
    if (qIndex !== -1) {
      query = raw.slice(qIndex + 1);
      raw = raw.slice(0, qIndex);
    }
    if (!raw.startsWith("/")) raw = "/" + raw;
    var params = {};
    query.split("&").forEach(function (pair) {
      if (!pair) return;
      var parts = pair.split("=");
      params[decodeURIComponent(parts[0])] = decodeURIComponent(parts.slice(1).join("=") || "");
    });
    return { path: raw.replace(/\/+$/, "") || "/", params: params };
  }

  function typeLabel(type) {
    if (type === "case") return "Historical case";
    if (type === "theory") return "Theory";
    if (type === "today") return "Today";
    if (type === "philosophy") return "Dangerous philosophy";
    if (type === "defense") return "Defense";
    if (type === "source") return "Source";
    if (type === "entity") return "Person or group";
    if (type === "synthesis") return "Synthesis";
    if (type === "brief") return "Brief";
    if (type === "index") return "Index";
    if (type === "log") return "Log";
    return type;
  }

  function statusClass(status) {
    var value = String(status || "").toUpperCase();
    if (value.indexOf("CONTESTED") !== -1) return "status-contested";
    if (value.indexOf("ALLEGATION") !== -1) return "status-allegation";
    if (value.indexOf("THEORY") !== -1) return "status-theory";
    if (value.indexOf("MIXED") !== -1) return "status-mixed";
    if (value.indexOf("DOCUMENTED") !== -1) return "status-documented";
    return "status-plain";
  }

  function pageCard(page) {
    return (
      '<a class="card" href="' +
      escapeHtml(page.route) +
      '">' +
      '<span class="card-kicker">' +
      escapeHtml(typeLabel(page.type)) +
      "</span>" +
      "<strong>" +
      escapeHtml(page.title) +
      "</strong>" +
      '<span class="card-summary">' +
      escapeHtml(page.summary || "") +
      "</span>" +
      (page.statusShort || page.status
        ? '<span class="status ' +
          statusClass(page.status) +
          '">' +
          escapeHtml(page.statusShort || page.status) +
          "</span>"
        : "") +
      "</a>"
    );
  }

  function pagesOf(type) {
    return state.library.pages.filter(function (page) {
      return page.type === type;
    });
  }

  function renderHome() {
    var lib = state.library;
    var paths = lib.paths
      .map(function (path) {
        return (
          '<article class="path-card">' +
          "<h2>" +
          escapeHtml(path.title) +
          "</h2>" +
          "<p>" +
          escapeHtml(path.blurb) +
          "</p>" +
          "<ul>" +
          path.items
            .slice(0, 6)
            .map(function (item) {
              return (
                '<li><a href="' +
                escapeHtml(item.route) +
                '">' +
                escapeHtml(item.title) +
                "</a></li>"
              );
            })
            .join("") +
          "</ul>" +
          '<p><a href="#/' +
          escapeHtml(path.id) +
          '">See all in this section</a></p>' +
          "</article>"
        );
      })
      .join("");

    main.innerHTML =
      '<section class="hero">' +
      '<p class="eyebrow">An honest public record</p>' +
      "<h1>How to Be Evil</h1>" +
      '<p class="standfirst">This site is named for the question people already ask. Its purpose is to show, as honestly as the public record allows, what evil people have done and are doing when they manipulate others.</p>' +
      '<div class="purpose"><p>Read it from the side of the person being targeted and from the side of the public. Each page says what was done, how it was recognized, who was harmed, how it was exposed or stopped, and how a reader can spot and resist a similar pattern. It does not give a playbook, a script, or a set of steps for manipulating, scamming, or harming anyone.</p></div>' +
      '<p class="hero-note">Proven cases are kept apart from theories and allegations. Contested claims are labeled. Sources are named. A related library, <a href="https://acolyer13.github.io/power-dynamics/" rel="noopener noreferrer">Architecture of Influence</a>, treats power and persuasion as something to decode and defend against.</p>' +
      '<dl class="counts">' +
      "<div><dt>Historical cases</dt><dd>" +
      lib.counts.cases +
      "</dd></div>" +
      "<div><dt>Theories</dt><dd>" +
      lib.counts.theories +
      "</dd></div>" +
      "<div><dt>Today</dt><dd>" +
      lib.counts.today +
      "</dd></div>" +
      "<div><dt>Defense pages</dt><dd>" +
      lib.counts.defense +
      "</dd></div>" +
      "</dl>" +
      "</section>" +
      '<section class="section">' +
      "<h2>Five readings</h2>" +
      '<div class="path-grid">' +
      paths +
      "</div>" +
      "</section>" +
      '<section class="section">' +
      "<h2>How to read a page</h2>" +
      "<p>Case, theory, today, philosophy, and defense pages use four parts: The Principle, The Mechanism, The Historical / Real-World Case, and The Defense. The Defense is the point of the page.</p>" +
      '<p class="cross-links"><a href="#/defense/how-not-to-be-manipulated">How not to be manipulated?</a> <a href="#/theories/half-truths">Half-truths</a> <a href="#/philosophy/evil-for-a-good-cause">Being evil for a good cause</a> <a href="#/syntheses/how-to-read-this-site">How to read this site</a> <a href="#/syntheses/proven-theory-allegation">Proven, theory, and allegation</a> <a href="#/about">About, sources, and limits</a></p>' +
      "</section>";
  }

  function renderSection(id) {
    var path = state.library.paths.find(function (item) {
      return item.id === id;
    });
    if (!path) {
      renderMissing();
      return;
    }
    main.innerHTML =
      '<header class="page-head">' +
      '<p class="eyebrow">Section</p>' +
      "<h1>" +
      escapeHtml(path.title) +
      "</h1>" +
      '<p class="standfirst">' +
      escapeHtml(path.blurb) +
      "</p>" +
      "</header>" +
      '<div class="card-grid">' +
      path.items
        .map(function (item) {
          return pageCard(state.pagesBySlug[item.slug]);
        })
        .join("") +
      "</div>";
  }

  function currentFilter() {
    return parseHash().params.type || "all";
  }

  function renderLibrary() {
    var filter = currentFilter();
    var types = [
      { id: "all", label: "All" },
      { id: "case", label: "Cases" },
      { id: "theory", label: "Theories" },
      { id: "today", label: "Today" },
      { id: "philosophy", label: "Philosophy" },
      { id: "defense", label: "Defense" },
      { id: "source", label: "Sources" },
      { id: "entity", label: "People" },
      { id: "synthesis", label: "Syntheses" },
    ];
    var pages = state.library.pages.filter(function (page) {
      if (filter === "all") return page.type !== "log" && page.type !== "index" && page.type !== "brief";
      return page.type === filter;
    });

    main.innerHTML =
      '<header class="page-head">' +
      '<p class="eyebrow">Catalog</p>' +
      "<h1>Library</h1>" +
      '<p class="standfirst">Filter the compiled wiki by type. Summaries come from the index.</p>' +
      "</header>" +
      '<div class="filters" role="navigation" aria-label="Library filters">' +
      types
        .map(function (type) {
          var href = type.id === "all" ? "#/library" : "#/library?type=" + type.id;
          var current = filter === type.id ? ' aria-current="page"' : "";
          return '<a class="filter"' + current + ' href="' + href + '">' + type.label + "</a>";
        })
        .join("") +
      "</div>" +
      '<p class="result-count">' +
      pages.length +
      " pages</p>" +
      '<div class="card-grid">' +
      pages.map(pageCard).join("") +
      "</div>";
  }

  function highlight(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var pattern = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(pattern, "ig"), function (match) {
      return "<mark>" + match + "</mark>";
    });
  }

  function renderSearch(query) {
    var q = (query || "").trim();
    var results = [];
    if (q) {
      var needle = q.toLowerCase();
      results = state.library.pages
        .map(function (page) {
          var hay = (page.title + " " + page.summary + " " + page.text).toLowerCase();
          var index = hay.indexOf(needle);
          if (index === -1) return null;
          var start = Math.max(0, index - 80);
          if (start > 0) {
            var space = page.text.indexOf(" ", start);
            if (space !== -1 && space < index) start = space + 1;
          }
          var snippet = page.text.slice(start, start + 220);
          if (start + 220 < page.text.length) {
            snippet = snippet.replace(/\s+\S*$/, "") + "…";
          }
          if (start > 0) snippet = "…" + snippet;
          return {
            page: page,
            snippet: snippet,
            score: page.title.toLowerCase().indexOf(needle) === -1 ? 1 : 0,
          };
        })
        .filter(Boolean)
        .sort(function (a, b) {
          return a.score - b.score || a.page.title.localeCompare(b.page.title);
        });
    }

    main.innerHTML =
      '<header class="page-head">' +
      '<p class="eyebrow">Full-text search</p>' +
      "<h1>Search</h1>" +
      '<p class="standfirst">Search runs in this browser over titles, summaries, and page text. Nothing is sent to a server.</p>' +
      "</header>" +
      (q
        ? '<p class="result-count">' + results.length + " matches for “" + escapeHtml(q) + "”</p>"
        : '<p class="result-count">Enter a term in the search field.</p>') +
      '<div class="search-results">' +
      results
        .map(function (result) {
          return (
            '<a class="search-hit" href="' +
            escapeHtml(result.page.route) +
            '">' +
            '<span class="card-kicker">' +
            escapeHtml(typeLabel(result.page.type)) +
            "</span>" +
            "<strong>" +
            highlight(result.page.title, q) +
            "</strong>" +
            "<span>" +
            highlight(result.snippet, q) +
            "</span>" +
            "</a>"
          );
        })
        .join("") +
      "</div>";
  }

  function renderAbout() {
    var about = state.pagesBySlug["how-to-read-this-site"];
    var limits = state.pagesBySlug["site-limits"];
    main.innerHTML =
      '<header class="page-head">' +
      '<p class="eyebrow">About</p>' +
      "<h1>About this site</h1>" +
      '<p class="standfirst">How to Be Evil is a static library. It names sources, labels how sure a claim is, and keeps defense in view.</p>' +
      "</header>" +
      '<div class="prose">' +
      "<h2>Purpose</h2>" +
      "<p>The title is blunt on purpose. The site exists so a reader can see what manipulators have done and are doing. It is written for victims, families, and the public.</p>" +
      "<h2>What it will not do</h2>" +
      "<p>It will not teach a person how to run a fraud, a cult, a propaganda shop, or a dark-pattern interface. Mechanism sections describe the pattern at the level a target or investigator would recognize. They leave out operational steps.</p>" +
      "<h2>Evidence labels</h2>" +
      "<p><strong>DOCUMENTED</strong> means a court record, official report, or widely checked historical account. <strong>THEORY</strong> means a scholarly or clinical framework. <strong>CONTESTED</strong> means serious sources disagree. <strong>ALLEGATION</strong> means a claim that has not been settled. <strong>MIXED</strong> means some parts are documented and other parts remain disputed.</p>" +
      "<h2>Privacy</h2>" +
      "<p>No accounts, cookies, analytics, ads, or outside fonts. The only thing stored is a light or dark theme choice, in this browser. GitHub Pages, like any host, keeps standard server logs that the curator does not see.</p>" +
      "<h2>Related sites</h2>" +
      '<p><a href="https://acolyer13.github.io/power-dynamics/" rel="noopener noreferrer">Architecture of Influence</a> covers power, persuasion research, and defense in a more forensic research-library form. Other Adam Colyer sites include <a href="https://acolyer13.github.io/daily-wisdom/" rel="noopener noreferrer">Daily Wisdom</a>, <a href="https://acolyer13.github.io/the-long-record/" rel="noopener noreferrer">The Long Record</a>, <a href="https://acolyer13.github.io/bible-book-by-book/" rel="noopener noreferrer">Bible Book by Book</a>, and <a href="https://acolyer13.github.io/colyer-encyclopedia/" rel="noopener noreferrer">Colyer Encyclopedia</a>.</p>' +
      "<h2>Corrections</h2>" +
      "<p>If a fact, date, or label is wrong, write to the curator at adamcolyer@gmail.com. Check the named sources before relying on any page.</p>" +
      "<h2>AI note</h2>" +
      "<p>An AI assistant drafted the wiki pages and the site code from public sources. The curator set the purpose and the exposure-not-instruction rule. Treat every page as a starting map, then open the cited record.</p>" +
      "</div>" +
      (about
        ? '<p><a href="' + escapeHtml(about.route) + '">Read how to use this site</a></p>'
        : "") +
      (limits
        ? '<p><a href="' + escapeHtml(limits.route) + '">Read the limits of this site</a></p>'
        : "") +
      '<p><a href="#/index">Open the wiki index</a> · <a href="#/brief">Read the brief</a> · <a href="#/library?type=source">Browse sources</a></p>';
  }

  function readingBlock(title, text) {
    return (
      '<section class="reading-block"><h2>' +
      escapeHtml(title) +
      "</h2><p>" +
      escapeHtml(text) +
      "</p></section>"
    );
  }

  function renderReading(page) {
    if (!page.reading) return "";
    return (
      '<section class="reading-frame" aria-label="Four-part reading">' +
      readingBlock("The Principle", page.reading.principle) +
      readingBlock("The Mechanism", page.reading.mechanism) +
      readingBlock("The Historical / Real-World Case", page.reading.caseStudy) +
      readingBlock("The Defense", page.reading.defense) +
      '<p class="reading-note">These four parts are the reading. Sources and linked pages follow.</p>' +
      "</section>"
    );
  }

  function renderPage(page) {
    var related = page.links
      .map(function (slug) {
        return state.pagesBySlug[slug];
      })
      .filter(Boolean);

    main.innerHTML =
      '<article class="wiki-page">' +
      '<header class="page-head">' +
      '<p class="eyebrow">' +
      escapeHtml(typeLabel(page.type)) +
      "</p>" +
      "<h1>" +
      escapeHtml(page.title) +
      "</h1>" +
      (page.status
        ? '<p class="status ' + statusClass(page.status) + '">' + escapeHtml(page.status) + "</p>"
        : "") +
      (page.summary ? '<p class="standfirst">' + escapeHtml(page.summary) + "</p>" : "") +
      "</header>" +
      renderReading(page) +
      (page.reading && page.htmlRest
        ? '<div class="prose page-sources">' + page.htmlRest + "</div>"
        : '<div class="prose">' + page.html + "</div>") +
      (related.length
        ? '<aside class="related"><h2>Linked pages</h2><ul>' +
          related
            .map(function (item) {
              return (
                '<li><a href="' +
                escapeHtml(item.route) +
                '">' +
                escapeHtml(item.title) +
                "</a></li>"
              );
            })
            .join("") +
          "</ul></aside>"
        : "") +
      "</article>";
  }

  function renderMissing() {
    main.innerHTML =
      '<header class="page-head">' +
      "<h1>Page not in this library</h1>" +
      '<p class="standfirst">The hash route does not match a compiled page. Return to <a href="#/library">the library</a>.</p>' +
      "</header>";
  }

  function setActiveNav(path) {
    var key = "home";
    if (path.indexOf("/history") === 0 || path.indexOf("/cases") === 0) key = "history";
    else if (path.indexOf("/theories") === 0) key = "theories";
    else if (path.indexOf("/today") === 0) key = "today";
    else if (path.indexOf("/philosophy") === 0) key = "philosophy";
    else if (path.indexOf("/defense") === 0) key = "defense";
    else if (
      path.indexOf("/library") === 0 ||
      path.indexOf("/sources") === 0 ||
      path.indexOf("/entities") === 0 ||
      path.indexOf("/syntheses") === 0 ||
      path.indexOf("/index") === 0
    ) {
      key = "library";
    } else if (path.indexOf("/about") === 0 || path.indexOf("/brief") === 0) key = "about";
    else if (path.indexOf("/search") === 0) key = "";
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (link) {
      if (link.getAttribute("data-nav") === key) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function render() {
    if (!state.library) return;
    var route = parseHash();
    var path = route.path;
    if (path === "/main") {
      if (history.replaceState) history.replaceState(null, "", "#/");
      path = "/";
    }
    setActiveNav(path);
    document.body.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");

    if (path === "/") renderHome();
    else if (path === "/history") renderSection("history");
    else if (path === "/theories") renderSection("theories");
    else if (path === "/today") renderSection("today");
    else if (path === "/philosophy") renderSection("philosophy");
    else if (path === "/defense") renderSection("defense");
    else if (path === "/library") renderLibrary();
    else if (path === "/about") renderAbout();
    else if (path === "/search") renderSearch(route.params.q || searchInput.value);
    else if (state.pagesByRoute["#" + path]) renderPage(state.pagesByRoute["#" + path]);
    else renderMissing();

    var heading = main.querySelector("h1");
    document.title = heading ? heading.textContent + " · How to Be Evil" : "How to Be Evil";
    if (path === "/search" && route.params.q && searchInput.value !== route.params.q) {
      searchInput.value = route.params.q;
    }
    if (document.activeElement !== searchInput) {
      window.scrollTo(0, 0);
    }
  }

  function bind() {
    var skipLink = document.getElementById("skip-link");
    skipLink.addEventListener("click", function (event) {
      event.preventDefault();
      main.focus({ preventScroll: false });
    });

    themeToggle.addEventListener("click", function () {
      setTheme(state.theme === "dark" ? "light" : "dark");
    });

    navToggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    var searchTimer = null;
    function runSearch() {
      var q = searchInput.value.trim();
      location.hash = q ? "#/search?q=" + encodeURIComponent(q) : "#/search";
    }

    searchInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") runSearch();
    });

    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(runSearch, 180);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "/" && document.activeElement !== searchInput) {
        event.preventDefault();
        searchInput.focus();
      }
    });

    window.addEventListener("hashchange", render);
  }

  initTheme();
  bind();

  fetch("./data/library.json")
    .then(function (response) {
      if (!response.ok) throw new Error("library.json missing");
      return response.json();
    })
    .then(function (library) {
      state.library = library;
      library.pages.forEach(function (page) {
        state.pagesBySlug[page.slug] = page;
        state.pagesByRoute[page.route] = page;
      });
      if (!location.hash || location.hash === "#main") location.hash = "#/";
      else render();
    })
    .catch(function (err) {
      main.innerHTML = "<h1>The library did not load</h1><p>" + escapeHtml(err.message) + "</p>";
    });
})();

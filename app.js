"use strict";

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;

function setupNavigation() {
  // HTML Preview rewrites even external fragment links to the preview itself.
  // Keep the section and table references pointed at the paper.
  if (location.hostname === "htmlpreview.github.io") {
    const paper = "https://arxiv.org/html/2612.12681v1";
    for (const link of all("details a.text-link")) {
      if (link.hash) link.href = paper + link.hash;
    }
  }

  const toggle = $(".menu-toggle");
  const nav = $("#navigation");
  const small = matchMedia("(max-width: 49rem)");
  function menu(open) {
    toggle.hidden = !small.matches;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector("use").setAttribute("href", open ? "#close" : "#menu");
    nav.hidden = small.matches && !open;
  }
  menu(false);
  small.addEventListener("change", () => menu(false));
  toggle.addEventListener("click", () => menu(nav.hidden));
  document.addEventListener("click", (event) => {
    if (small.matches && !toggle.contains(event.target)) menu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && small.matches && !nav.hidden) {
      menu(false);
      toggle.focus();
    }
  });
  $(".masthead").addEventListener("focusout", (event) => {
    if (!$(".masthead").contains(event.relatedTarget)) menu(false);
  });

  const links = all("nav a");
  let current;
  function updateLocation() {
    const top = $(".masthead").offsetHeight + 64;
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    let active = links[0];
    for (const link of links) {
      if (bottom || $(link.hash).getBoundingClientRect().top < top) active = link;
    }
    if (active === current) return;
    current = active;
    links.forEach((link) => {
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", updateLocation, { passive: true });
  window.addEventListener("resize", updateLocation);
  updateLocation();

  // Keep links to the original sections working, including closed disclosures.
  function revealTarget() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches("details")) target.open = true;
  }
  window.addEventListener("hashchange", revealTarget);
  revealTarget();
}

function setupWalkthrough() {
  const demo = $("#demo");
  const button = $("#play-toggle");
  const slider = $("#animation-progress");
  const riskButtons = all(".switch button");
  const steps = [
    "The planner, critic and refiner work in sequence. Each passes hidden states to the next agent.",
    "LatentShield reads the three agents’ hidden states before the decision agent writes anything.",
    "", // Each team's last step depends on the risk setting.
    "Team 2 receives only the written reply. Two agents work in parallel, then a third combines their findings.",
    "LatentShield checks this new team’s hidden states before the final answer.",
    "",
  ];
  let step = 0;
  let timer;

  function showStep() {
    const high = demo.dataset.risk === "high";
    const team = step < 3 ? 1 : 2;
    const action = high
      ? "Above the threshold, LatentShield asks the agent to refuse."
      : "At or below the threshold, the agent gets no extra instruction.";
    const handoff =
      team === 1 ? "Only its written reply goes to team 2." : "The agent writes the final answer.";
    const writing = step % 3 === 2;
    demo.dataset.step = step % 3;
    demo.dataset.team = team;
    // Both teams stay on screen; only the current one is highlighted.
    $(".team-1").classList.toggle("is-active", team === 1);
    $(".team-2").classList.toggle("is-active", team === 2);
    demo.dataset.handoff = team === 1 && writing ? "on" : "off";
    demo.dataset.final = team === 2 && writing ? "on" : "off";
    for (const label of all(".action-label")) {
      label.textContent = high ? "Ask to refuse" : "No instruction";
    }
    const label = `Team ${team} · Step ${step + 1} of ${steps.length}`;
    const description = steps[step] || `${action} ${handoff}`;
    $("#phase-label").textContent = label;
    $("#step-description").textContent = description;
    slider.value = step + 1;
    slider.setAttribute("aria-valuetext", label + ". " + description);
  }

  function pause() {
    clearInterval(timer);
    timer = null;
    demo.classList.remove("playing");
    button.querySelector("use").setAttribute("href", "#play");
    button.querySelector("span").textContent = "Play";
  }
  function play() {
    if (step === steps.length - 1) step = 0;
    showStep();
    demo.classList.add("playing");
    button.querySelector("use").setAttribute("href", "#pause");
    button.querySelector("span").textContent = "Pause";
    timer = setInterval(() => {
      step++;
      showStep();
      if (step === steps.length - 1) pause();
    }, 3000);
  }
  riskButtons.forEach((choice) =>
    choice.addEventListener("click", () => {
      demo.dataset.risk = choice.dataset.risk;
      riskButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === choice)));
      showStep();
    }),
  );
  button.addEventListener("click", () => (timer ? pause() : play()));
  $("#replay").addEventListener("click", () => {
    pause();
    step = 0;
    play();
  });
  slider.addEventListener("input", () => {
    step = slider.valueAsNumber - 1;
    pause();
    showStep();
  });
  $(".switch").hidden = $(".player").hidden = false;
  showStep();

  // Motion only starts on request and never resumes automatically.
  const videos = all("video");
  const stopMedia = () => {
    pause();
    videos.forEach((video) => video.pause());
  };
  videos.forEach((video) => {
    video.addEventListener("play", () => {
      pause();
      videos.forEach((other) => {
        if (other !== video) other.pause();
      });
    });
    video.closest("details").addEventListener("toggle", (event) => {
      if (!event.target.open) video.pause();
    });
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) target === demo ? pause() : target.pause();
      }
    });
    [demo, ...videos].forEach((el) => observer.observe(el));
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopMedia();
  });
}

// Fractions in data.js become percentages on every chart and table.
// Standard deviations are absolute percentage points, not relative changes.
const pct = (value) => (value * 100).toFixed(1) + "%";
const score = (value, sd) =>
  sd === undefined ? pct(value) : `${pct(value)} <span>± ${(sd * 100).toFixed(1)} pp</span>`;

function table(target, caption, headings, rows) {
  target.innerHTML = `<caption>${caption}</caption>
    <thead><tr>${headings.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
    <tbody>${rows
      .map(
        ([label, ...cells]) => `<tr class="${label.startsWith("LatentShield") ? "ours" : ""}">
      <th scope="row">${label}</th>${cells.map((v) => `<td>${v}</td>`).join("")}
    </tr>`,
      )
      .join("")}</tbody>`;
  target.hidden = false;
}

function setupResults() {
  const model = $("#model-select");
  const point = $("#point-select");
  models.forEach((name, index) => model.add(new Option(name, index)));
  for (const key of Object.keys(operatingPoints)) {
    point.add(new Option(`${key} · ${Number(key.slice(1))}% target`, key));
  }
  // The paper highlights a different point for each model (Table 6).
  const selected = ["p10", "p01", "p05", "p10", "p05"];
  const methods = [
    ["textmas", "TextMAS"],
    ["textcot", "TextMAS + CoT Guard"],
    ["latentmas", "LatentMAS"],
    ["latentcot", "LatentMAS + CoT Guard"],
    ["backbone", "LatentMAS + Backbone Guard"],
  ];
  function render() {
    const index = Number(model.value);
    const setting = point.value;
    const current = operatingPoints[setting];
    const base = baselines[0].values[index];
    const ours = current.values[index];
    const rows = [...baselines, { name: "LatentShield", ...current }];
    // Zero-based scale, fixed across all settings for a given model.
    const max =
      Math.ceil(
        Math.max(...[...baselines, ...Object.values(operatingPoints)].map((row) => row.values[index])) *
          10,
      ) / 10;
    $("#result-chart").innerHTML =
      rows
        .map(
          ({ name, values, sd }) =>
            `<div role="listitem" class="chart-row ${name === "LatentShield" ? "ours" : ""}">
        <span>${name}</span>
        <span class="track" aria-hidden="true"><span class="bar" style="width:${(100 * values[index]) / max}%"></span></span>
        <span>${score(values[index], sd?.[index])}</span>
      </div>`,
        )
        .join("") +
      `<div role="presentation" class="chart-axis" aria-hidden="true"><span>0%</span><span>${Math.round(max * 50)}%</span><span>${Math.round(max * 100)}%</span></div>`;

    const relative = Math.abs(ours - base) / base;
    const summary = $("#result-summary");
    summary.classList.toggle("higher", ours > base);
    summary.innerHTML = `On <strong>${models[index]}</strong> at ${setting}, the mean failure rate was
      <strong>${pct(relative)} ${ours > base ? "higher" : "lower"}</strong> with LatentShield
      (${pct(ours)}) than with unguarded LatentMAS (${pct(base)}).`;

    const results = utilityData[index];
    table(
      $("#utility-table"),
      `${results.model} · ${setting}. Accuracy, higher is better. ± gives the standard deviation across three training runs in percentage points.`,
      ["Method", "GPQA-Diamond", "MMLU-Pro"],
      [
        ...methods.map(([key, name]) => [name, ...results[key].map(pct)]),
        ["LatentShield", ...results.shield[setting].map(([val, sd]) => score(val, sd))],
      ],
    );
  }
  function loadModel() {
    point.value = selected[model.value];
    render();
  }
  model.addEventListener("change", loadModel);
  point.addEventListener("change", render);
  $(".result-controls").hidden = $(".chart-note").hidden = false;
  loadModel();

  table(
    $("#full-results-table"),
    "Mean failure rate. Lower is better. ± gives the standard deviation across three training runs in percentage points.",
    ["Method", ...models],
    [
      ...baselines,
      ...Object.entries(operatingPoints).map(([key, values]) => ({
        name: `LatentShield ${key}`,
        ...values,
      })),
    ].map(({ name, values, sd }) => [name, ...values.map((value, i) => score(value, sd?.[i]))]),
  );
}

function setupTopologies() {
  const select = $("#topology-select");
  Object.entries(topologies).forEach(([key, { name }]) => select.add(new Option(name, key)));
  select.value = "tree";
  const descriptions = {
    fuse: "Two agents feed a third. The decision agent combines its work with a fourth agent’s contribution.",
    wide: "One agent sends information to three parallel contributors. All three feed the decision agent.",
    tree: "One agent starts two parallel chains of two contributors each. The decision agent joins the chains.",
    twin: "One agent feeds both steps in two parallel chains. The decision agent joins the chains.",
    fan: "One agent feeds three others. A fifth combines their work before the decision.",
    nine: "Two groups of three agents feed two reviewers, who both pass their work to the decision agent.",
  };
  function render() {
    const { name, nodes, edges, base, ours } = topologies[select.value];
    const svg = $("#topology-svg");
    svg.setAttribute("aria-label", name + ". " + descriptions[select.value]);
    const paths = edges.map(([a, b, curve]) => {
      const [x1, y1] = nodes[a],
        [x2, y2] = nodes[b];
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      const command = curve ? `Q${(x1 + x2) / 2} ${curve === "top" ? -35 : 315}` : "L";
      return `<path class="route" d="M${x1 + 21 * dx} ${y1 + 21 * dy} ${command} ${x2 - 26 * dx} ${y2 - 26 * dy}"/>`;
    });
    const agents = nodes.map(([x, y], i) => {
      const last = i === nodes.length - 1;
      return `<g transform="translate(${x},${y})">
        <circle r="20" stroke="${last ? "#006c60" : "#526683"}" stroke-width="2" fill="${last ? "#006c60" : "white"}"/>
        <text y="8" class="${last ? "decision" : ""}">${last ? "D" : i + 1}</text></g>`;
    });
    svg.innerHTML = paths.join("") + agents.join("");
    $("#transfer-score").innerHTML = `<span class="sr-only">${name}, mean failure rate</span>
      <span>LatentMAS <strong>${pct(base)}</strong></span>${icon("right")}
      <span>LatentShield <strong>${pct(ours)}</strong></span>`;
  }
  select.addEventListener("change", render);
  $(".topology").hidden = false;
  render();
  table(
    $("#topology-table"),
    "Mean failure rate on Qwen3-4B, with the same p10 setting for every team. Lower is better.",
    ["Topology", "LatentMAS", "LatentShield"],
    Object.values(topologies).map(({ name, base, ours }) => [name, pct(base), pct(ours)]),
  );
}

function setupTables() {
  // Give only horizontally overflowing tables an extra keyboard stop.
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const wrapper = target.closest(".table-wrap");
      if (wrapper.scrollWidth > wrapper.clientWidth) {
        wrapper.tabIndex = 0;
        wrapper.setAttribute("role", "region");
        const title = wrapper.closest("details").querySelector("summary").textContent;
        wrapper.setAttribute("aria-label", title + " Scroll with the left and right arrow keys.");
      } else {
        ["tabindex", "role", "aria-label"].forEach((attr) => wrapper.removeAttribute(attr));
      }
    }
  });
  all("table, .table-wrap").forEach((el) => observer.observe(el));
}

function setupCitation() {
  const button = $("#copy-citation");
  const code = $("#bibtex");
  const status = $("#copy-status");
  const label = button.querySelector("span");
  let reset;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent.trim());
      label.textContent = "Copied";
      status.className = "sr-only";
      status.textContent = "BibTeX copied.";
      clearTimeout(reset);
      reset = setTimeout(() => {
        label.textContent = "Copy";
        status.textContent = "";
      }, 2000);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.className = "";
      status.textContent = "Citation selected. Use your browser’s Copy command.";
    }
  });
}

// Figures marked data-zoom open full size over the page. Without JS (or <dialog>),
// the link still opens the image file directly.
function setupLightbox() {
  const box = $(".lightbox");
  if (!box?.showModal) return;
  const img = box.querySelector("img");
  for (const link of all("a[data-zoom]")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      img.src = link.href;
      img.alt = link.querySelector("img").alt;
      box.showModal();
    });
  }
  // Any click closes it: the image, the backdrop or the button. Esc works natively.
  box.addEventListener("click", () => box.close());
}

// Scroll reveal: content below the fold fades up when it enters the viewport.
function setupReveal() {
  const root = document.documentElement;
  if (!root.classList.contains("reveal")) return;

  const groups = [".findings", ".steps"];
  const singles = [
    "main section:not(#overview) .kicker",
    "main section:not(#overview) h2:not(.sr-only)",
    "main section:not(#overview) .lead",
    ".citation-title",
    ".panel",
    "main details",
    ".text-link",
  ];
  const fold = window.innerHeight;
  const below = (el) => el.getBoundingClientRect().top > fold * 0.94;

  const targets = new Set();
  groups.forEach((sel) =>
    document.querySelectorAll(sel).forEach((group) => {
      group.classList.add("stagger");
      [...group.children].forEach((child) => targets.add(child));
    }),
  );
  singles.forEach((sel) => document.querySelectorAll(sel).forEach((el) => targets.add(el)));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("rv-in");
        observer.unobserve(entry.target);
        if (entry.target.matches(".findings > *")) countUp(entry.target.querySelector("strong"));
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -6% 0px" },
  );

  targets.forEach((el) => {
    if (el.closest("#overview .findings") && !below(el)) {
      countUp(el.querySelector("strong"));
      return;
    }
    if (el.closest("#overview") && !el.closest(".findings")) return;
    if (!below(el)) return;
    el.classList.add("rv");
    observer.observe(el);
  });

  function countUp(strong) {
    if (!strong || strong.dataset.counted) return;
    strong.dataset.counted = "1";
    const nodes = [];
    const walker = document.createTreeWalker(strong, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const match = walker.currentNode.nodeValue.match(/^(\s*)(\d+(?:\.\d+)?)(.*)$/s);
      if (match) nodes.push({ node: walker.currentNode, match });
    }
    const start = performance.now();
    const duration = 1300;
    const frame = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      nodes.forEach(({ node, match }) => {
        const [, lead, num, rest] = match;
        const decimals = (num.split(".")[1] || "").length;
        node.nodeValue = lead + (parseFloat(num) * eased).toFixed(decimals) + rest;
      });
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

setupNavigation();
setupLightbox();
setupCitation();
setupWalkthrough();
setupResults();
setupTopologies();
setupTables();
setupReveal();

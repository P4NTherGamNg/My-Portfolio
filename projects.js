(async function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const link = u => (/^https?:\/\//i.test(u || "") ? u : "");

  // Shown ONLY while Firebase is not configured (so you can preview the design).
  const DEMO = [
    { title: "Personal Portfolio Website", description: "This portfolio: a responsive dark-themed site with an admin panel, Firebase database, skills, gallery and a contact-message inbox.", tags: ["HTML", "CSS", "JavaScript", "Firebase"], liveUrl: "", codeUrl: "", year: "2026", image: "" },
    { title: "Sample project one", description: "This is a sample card. Add your real projects from the admin panel (Projects tab) and these samples disappear automatically.", tags: ["Python"], liveUrl: "", codeUrl: "", year: "2026", image: "" },
    { title: "Sample project two", description: "Each project can have a cover image, a description, technology tags, a live demo link and a source-code link.", tags: ["MySQL", "Java"], liveUrl: "", codeUrl: "", year: "2025", image: "" }
  ];

  let projects = [];
  let status = "ok"; // ok | error
  const cfg = window.FIREBASE_CONFIG;
  const configured = cfg && cfg.projectId && !/^PASTE/.test(cfg.projectId);

  if (configured) {
    try {
      const base = "https://www.gstatic.com/firebasejs/10.12.2/";
      const { initializeApp } = await import(base + "firebase-app.js");
      const { getFirestore, collection, getDocs, query, orderBy, doc, getDoc } = await import(base + "firebase-firestore.js");
      const db = getFirestore(initializeApp(cfg));
      const snap = await getDocs(query(collection(db, "projects"), orderBy("order")));
      projects = snap.docs.map(d => d.data());
      try { // keep footer contact details in sync with the admin panel
        const c = await getDoc(doc(db, "site", "content"));
        const k = c.exists() && c.data().contact;
        if (k && k.email && k.phone) {
          $("#footer-contact").innerHTML = '<i class="fas fa-envelope"></i> ' + esc(k.email) + ' &nbsp;|&nbsp; <i class="fas fa-phone"></i> ' + esc(k.phone);
        }
      } catch (e) { /* optional */ }
    } catch (e) {
      console.warn("Could not load projects:", e);
      status = "error";
    }
  } else {
    projects = DEMO;
  }

  const grid = $("#projects-grid"), filters = $("#filters"), empty = $("#empty");
  const modal = $("#pmodal"), mcontent = $("#pmodal-content");
  let active = "All";

  function media(p) {
    const img = /^data:image\//.test(p.image || "") ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : '<i class="fas fa-laptop-code"></i>';
    return img;
  }
  function actions(p) {
    const live = link(p.liveUrl), code = link(p.codeUrl);
    const a = [];
    if (live) a.push(`<a class="btn btn-sm" href="${esc(live)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square"></i>Live demo</a>`);
    if (code) a.push(`<a class="btn btn-outline btn-sm" href="${esc(code)}" target="_blank" rel="noopener noreferrer"><i class="fab fa-github"></i>Source code</a>`);
    return a.length ? `<div class="project-actions">${a.join("")}</div>` : "";
  }
  const tagsHTML = p => (p.tags && p.tags.length ? `<div class="project-tags">${p.tags.map(t => `<span class="ptag">${esc(t)}</span>`).join("")}</div>` : "");

  function render() {
    const all = [...new Set(projects.flatMap(p => p.tags || []))];
    if (active !== "All" && !all.includes(active)) active = "All";
    filters.innerHTML = all.length > 1 ? ["All", ...all].map(t => `<button class="filter${t === active ? " on" : ""}" data-t="${esc(t)}" type="button">${esc(t)}</button>`).join("") : "";

    if (status === "error" || !projects.length) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      $("#empty-title").textContent = status === "error" ? "Could not load projects" : "No projects yet";
      $("#empty-text").textContent = status === "error" ? "Please check your connection and try again later." : "New projects will appear here soon.";
      return;
    }
    empty.classList.add("hidden");
    let n = 0;
    grid.innerHTML = projects.map((p, i) => {
      if (active !== "All" && !(p.tags || []).includes(active)) return "";
      return `<article class="project-card" data-i="${i}" tabindex="0" style="--d:${n++}">
        <div class="project-media">${media(p)}${p.year ? `<span class="project-year">${esc(p.year)}</span>` : ""}</div>
        <div class="project-body">
          ${tagsHTML(p)}
          <h3>${esc(p.title)}</h3>
          <p class="project-desc">${esc(p.description)}</p>
          ${actions(p)}
        </div></article>`;
    }).join("");
  }

  function openModal(i) {
    const p = projects[i]; if (!p) return;
    mcontent.innerHTML = `<div class="project-media">${media(p)}</div>
      <div class="pmodal-body">${tagsHTML(p)}<h2>${esc(p.title)}</h2>
      <p class="full">${esc(p.description)}</p>${p.year ? `<p class="full" style="opacity:.7">${esc(p.year)}</p>` : ""}${actions(p)}</div>`;
    modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  const closeModal = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; };

  filters.addEventListener("click", e => {
    const b = e.target.closest(".filter"); if (!b) return;
    active = b.dataset.t; render();
  });
  grid.addEventListener("click", e => {
    if (e.target.closest("a")) return;
    const c = e.target.closest(".project-card"); if (c) openModal(+c.dataset.i);
  });
  grid.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.target.closest("a")) return;
    const c = e.target.closest(".project-card"); if (c) openModal(+c.dataset.i);
  });
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  $("#pmodal-close").addEventListener("click", closeModal);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  render();
})();

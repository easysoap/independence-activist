(function () {
  const $ = (s) => document.querySelector(s);
  const grid = $("#grid"), filters = $("#filters"), hint = $("#hint");
  const modal = $("#modal"), notesModal = $("#notes");
  const MAX = 5;
  let current = "전체", query = "";
  let visible = HEROES.slice();
  let openIdx = -1;

  const byId = (id) => HEROES.find((h) => h.id === id);
  const imgSrc = (h) => `images/${h.id}.jpg`;

  /* ── 저장소 (막혀 있어도 동작하도록 예외 처리) ── */
  const store = {
    get() { try { return JSON.parse(localStorage.getItem("heroNotes") || "null"); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem("heroNotes", JSON.stringify(v)); } catch (e) {} }
  };
  let notes = store.get() || { ids: [], effort: {}, feel: "", who: "" };
  const save = () => { store.set(notes); updateCount(); };
  function updateCount() {
    $("#note-count").textContent = notes.ids.length + "/" + MAX;
  }

  /* ── 낱말 풀이 자동 표시 (각 글에서 낱말당 처음 한 번만) ── */
  const terms = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
  function termify(text) {
    let out = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const used = new Set();
    terms.forEach((t) => {
      if (used.has(t) || !out.includes(t)) return;
      used.add(t);
      out = out.replace(t, `<span class="term" tabindex="0" data-def="${GLOSSARY[t]}">${t}</span>`);
    });
    return out;
  }

  /* ── 사진 ── */
  function fallback(img, h) {
    img.onerror = null;
    img.src = "data:image/svg+xml;utf8," + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 240'><rect width='200' height='240' fill='#e9dcc3'/>` +
      `<rect x='50' y='70' width='100' height='100' rx='6' fill='none' stroke='#9b2d20' stroke-width='6'/>` +
      `<text x='100' y='142' font-size='64' text-anchor='middle' fill='#9b2d20' font-family='serif'>${h.name.charAt(0)}</text></svg>`);
  }
  function makeImg(h) {
    const img = new Image();
    img.alt = h.name + " 사진"; img.loading = "lazy";
    img.onerror = () => fallback(img, h);
    img.src = imgSrc(h);
    return img;
  }

  /* ── 인물 목록 ── */
  $("#count").textContent = HEROES.length;

  function renderFilters() {
    const cats = ["전체", "예시 인물", "추가 인물", ...new Set(HEROES.map((h) => h.category))];
    filters.innerHTML = "";
    cats.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = c;
      b.className = "chip" + (c === current ? " on" : "");
      b.onclick = () => { current = c; renderFilters(); renderGrid(); };
      filters.appendChild(b);
    });
  }

  function renderGrid() {
    visible = HEROES.filter((h) => {
      const okCat = current === "전체" ? true : current === "예시 인물" ? h.sample :
        current === "추가 인물" ? !h.sample : h.category === current;
      const okQ = !query || h.name.includes(query) || h.hanja.includes(query);
      return okCat && okQ;
    });
    hint.textContent = visible.length ? (CATEGORY_HINT[current] || "") : "찾는 인물이 없어요.";
    grid.innerHTML = "";
    visible.forEach((h, i) => {
      const card = document.createElement("article");
      card.className = "card"; card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", h.name + " 자세히 보기");
      const fig = document.createElement("div");
      fig.className = "card-photo";
      fig.appendChild(makeImg(h));
      if (h.sample) fig.insertAdjacentHTML("beforeend", '<span class="badge">예시</span>');
      const body = document.createElement("div");
      body.className = "card-body";
      body.innerHTML = `<span class="tag">${h.category}</span><h3 class="brush">${h.name}</h3>
        <p class="yrs">${h.years}</p><p class="ttl">${h.title}</p>`;
      card.append(fig, body);
      card.onclick = () => openModal(i);
      card.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(i); } };
      grid.appendChild(card);
    });
  }
  $("#search").addEventListener("input", (e) => { query = e.target.value.trim(); renderGrid(); });

  /* 어디서든 id 로 인물 열기 */
  function openById(id) {
    let i = visible.findIndex((h) => h.id === id);
    if (i < 0) { current = "전체"; query = ""; $("#search").value = ""; renderFilters(); renderGrid(); i = visible.findIndex((h) => h.id === id); }
    if (i >= 0) openModal(i);
  }

  /* ── 인물 상세 ── */
  function openModal(i) {
    openIdx = (i + visible.length) % visible.length;
    const h = visible[openIdx];
    const im = $("#m-img");
    im.onerror = () => fallback(im, h);
    im.src = imgSrc(h); im.alt = h.name + " 사진";
    $("#m-credit").textContent = "사진: " + h.photoCredit;
    $("#m-cat").textContent = h.category;
    $("#m-name").textContent = h.name;
    $("#m-hanja").textContent = `${h.hanja} · ${h.years}`;
    $("#m-title").textContent = h.title;
    $("#m-summary").innerHTML = termify(h.summary);
    $("#m-efforts").innerHTML = h.efforts.map((e) => `<li>${termify(e)}</li>`).join("");
    $("#m-events").textContent = h.events;
    $("#m-meaning").innerHTML = termify(h.meaning);
    $("#m-place").textContent = h.place;

    // 관련 사건
    const evBox = $("#m-ev"); evBox.innerHTML = "";
    EVENTS.filter((e) => e.people.includes(h.id)).forEach((e) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = `<b>${e.year} ${e.name}</b> — ${e.what}`;
      b.onclick = () => { closeModal(); showTab("events"); document.getElementById("tabs-top").scrollIntoView(); };
      evBox.appendChild(b);
    });
    if (!evBox.children.length) evBox.textContent = "위 ‘한 줄 소개’와 ‘노력’을 참고하세요.";

    // 추천 영상 + 검색 링크
    const vd = VIDEOS[h.id], vb = $("#m-vid");
    if (vd) {
      vb.hidden = false;
      $("#m-vid-link").href = "https://www.youtube.com/watch?v=" + vd.id;
      $("#m-vid-title").textContent = vd.title;
      $("#m-vid-meta").textContent = `${vd.channel} · ${vd.len}`;
    } else vb.hidden = true;
    $("#m-video").href = "https://www.youtube.com/results?search_query=" +
      encodeURIComponent(h.name + " 독립운동가 쉽게 알아보기");

    refreshNoteBtn(h);
    modal.hidden = false;
    document.body.classList.add("lock");
    modal.querySelector(".modal-card").scrollTop = 0;
  }

  function refreshNoteBtn(h) {
    const b = $("#m-note");
    const has = notes.ids.includes(h.id);
    b.textContent = has ? "✓ 조사 노트에 담김 (누르면 빼기)" : "📝 조사 노트에 담기";
    b.classList.toggle("on", has);
    b.onclick = () => {
      if (has) notes.ids = notes.ids.filter((x) => x !== h.id);
      else if (notes.ids.length >= MAX) { alert_("조사 노트에는 최대 " + MAX + "명까지 담을 수 있어요."); return; }
      else notes.ids.push(h.id);
      save(); refreshNoteBtn(h);
    };
  }
  function alert_(msg) {
    const b = $("#m-note"); const old = b.textContent; b.textContent = msg;
    setTimeout(() => refreshNoteBtn(visible[openIdx]), 1800);
  }

  function closeModal() { modal.hidden = true; document.body.classList.remove("lock"); }
  modal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeModal(); });
  $("#m-prev").onclick = () => openModal(openIdx - 1);
  $("#m-next").onclick = () => openModal(openIdx + 1);

  /* ── 조사 노트 ── */
  function renderNotes() {
    $("#n-who").value = notes.who || "";
    $("#n-feel").value = notes.feel || "";
    const list = $("#n-list"); list.innerHTML = "";
    if (!notes.ids.length) list.innerHTML = '<p class="muted">아직 담은 인물이 없어요. 인물 카드를 눌러 [조사 노트에 담기]를 눌러 보세요.</p>';
    notes.ids.forEach((id, n) => {
      const h = byId(id); if (!h) return;
      const box = document.createElement("div"); box.className = "n-item";
      box.innerHTML = `<h4><span>${n + 1}. ${h.name}</span><button type="button">빼기</button></h4>
        <label class="f-l">나라를 되찾기 위한 노력 (내 말로 써 보세요)
          <textarea rows="3"></textarea></label>
        <details><summary>참고: 이 사이트의 설명 보기</summary><p>${h.summary}</p></details>`;
      const ta = box.querySelector("textarea");
      ta.value = notes.effort[id] || "";
      ta.oninput = () => { notes.effort[id] = ta.value; save(); };
      box.querySelector("button").onclick = () => { notes.ids = notes.ids.filter((x) => x !== id); save(); renderNotes(); };
      list.appendChild(box);
    });
  }
  function openNotes() { renderNotes(); $("#n-msg").textContent = ""; notesModal.hidden = false; document.body.classList.add("lock"); }
  function closeNotes() { notesModal.hidden = true; document.body.classList.remove("lock"); }
  $("#open-notes").onclick = openNotes;
  notesModal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close-notes")) closeNotes(); });
  $("#n-who").oninput = (e) => { notes.who = e.target.value; save(); };
  $("#n-feel").oninput = (e) => { notes.feel = e.target.value; save(); };
  function notesText() {
    const lines = [`[조사 보고서] ${notes.who || ""}`, ""];
    notes.ids.forEach((id, n) => lines.push(`${n + 1}. ${byId(id).name}`, `   노력: ${notes.effort[id] || ""}`, ""));
    lines.push("<배울 점과 느낀 점>", notes.feel || "");
    return lines.join("\n");
  }
  $("#n-copy").onclick = () => {
    const msg = $("#n-msg");
    try { navigator.clipboard.writeText(notesText()).then(() => msg.textContent = "복사했어요!", () => msg.textContent = "복사에 실패했어요. 직접 선택해서 복사해 주세요."); }
    catch (e) { msg.textContent = "복사에 실패했어요. 직접 선택해서 복사해 주세요."; }
  };
  $("#n-print").onclick = () => { try { window.print(); } catch (e) {} };
  $("#n-clear").onclick = () => {
    if ($("#n-clear").dataset.sure !== "1") { $("#n-clear").dataset.sure = "1"; $("#n-clear").textContent = "정말 지울까요? (한 번 더)"; return; }
    notes = { ids: [], effort: {}, feel: "", who: "" }; save(); renderNotes();
    $("#n-clear").dataset.sure = ""; $("#n-clear").textContent = "모두 지우기";
  };

  document.addEventListener("keydown", (e) => {
    if (!notesModal.hidden) { if (e.key === "Escape") closeNotes(); return; }
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") openModal(openIdx - 1);
    if (e.key === "ArrowRight") openModal(openIdx + 1);
  });

  /* ── 사건 ── */
  const evList = $("#events-list");
  EVENTS.forEach((e) => {
    const d = document.createElement("div"); d.className = "ev";
    d.innerHTML = `<span class="yr">${e.year}</span><h3>${e.name}</h3>
      <p>${termify(e.what)}</p><p><b>의의</b> ${termify(e.meaning)}</p><div class="who"></div>`;
    e.people.forEach((id) => {
      const h = byId(id); if (!h) return;
      const b = document.createElement("button"); b.type = "button"; b.textContent = h.name;
      b.onclick = () => openById(id);
      d.querySelector(".who").appendChild(b);
    });
    evList.appendChild(d);
  });

  /* ── 지도 ── */
  const svg = $("#mapsvg"), NS = "http://www.w3.org/2000/svg";
  const LAND = {"China":"중국","South Korea":"","North Korea":"","Japan":"일본","Russia":"러시아","Mongolia":"몽골","Taiwan":""};
  Object.keys(MAP_PATHS).forEach((n) => {
    const pa = document.createElementNS(NS, "path"); pa.setAttribute("d", MAP_PATHS[n]);
    pa.setAttribute("class", "land" + (/Korea/.test(n) ? " kr" : "")); svg.appendChild(pa);
  });
  [["중국",150,330],["러시아",470,60],["몽골",190,110],["일본",585,260],["대한민국 · 한반도",488,222]].forEach(([t,x,y]) => {
    const tx = document.createElementNS(NS, "text"); tx.setAttribute("x", x); tx.setAttribute("y", y);
    tx.setAttribute("class", "cn"); tx.textContent = t; svg.appendChild(tx);
  });
  const X = (lon) => (lon - 100) * 14, Y = (lat) => (55 - lat) * 14;
  PLACES.forEach((p) => {
    const g = document.createElementNS(NS, "g"); g.setAttribute("class", "pt"); g.setAttribute("tabindex", "0");
    const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", X(p.lon)); c.setAttribute("cy", Y(p.lat)); c.setAttribute("r", 8);
    const t = document.createElementNS(NS, "text"); const lb = p.lab || [12, 5, "start"]; t.setAttribute("x", X(p.lon) + lb[0]); t.setAttribute("y", Y(p.lat) + lb[1]); t.setAttribute("text-anchor", lb[2]); t.textContent = p.name;
    g.append(c, t); svg.appendChild(g);
    const show = () => {
      svg.querySelectorAll(".pt").forEach((n) => n.classList.remove("on")); g.classList.add("on");
      const info = $("#map-info");
      info.innerHTML = `<b>${p.name}</b> — ${p.note}<div class="who"></div>`;
      p.people.forEach((id) => {
        const h = byId(id); if (!h) return;
        const b = document.createElement("button"); b.type = "button"; b.textContent = h.name; b.onclick = () => openById(id);
        info.querySelector(".who").appendChild(b);
      });
    };
    g.onclick = show; g.onkeydown = (e) => { if (e.key === "Enter") show(); };
  });

  /* ── 낱말 풀이 목록 ── */
  const gl = $("#gloss");
  Object.keys(GLOSSARY).forEach((k) => { gl.insertAdjacentHTML("beforeend", `<div><dt>${k}</dt><dd>${GLOSSARY[k]}</dd></div>`); });

  /* ── 탭 ── */
  const tabs = document.querySelectorAll(".tab");
  function showTab(name) {
    tabs.forEach((t) => { const on = t.dataset.tab === name; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
    document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.id !== name; });
  }
  tabs.forEach((t) => (t.onclick = () => { showTab(t.dataset.tab); document.getElementById("tabs-top").scrollIntoView({ behavior: "smooth" }); }));
  // 상세 창에서 사건 버튼 누르면 사건 탭으로
  window.__showTab = showTab;

  renderFilters(); renderGrid(); updateCount(); showTab("heroes");
})();

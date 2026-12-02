(function () {
  const $ = (s) => document.querySelector(s);
  const grid = $("#grid"), filters = $("#filters"), hint = $("#hint");
  const modal = $("#modal");
  let current = "전체";
  let visible = HEROES.slice();
  let openIdx = -1;

  $("#count").textContent = HEROES.length;

  const imgSrc = (h) => `images/${h.id}.jpg`;
  const initial = (h) => h.name.charAt(0);

  // 사진이 없을 때 보여 줄 낙관(도장) 모양 대체 이미지
  function fallback(img, h) {
    img.onerror = null;
    img.src = "data:image/svg+xml;utf8," + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 240'><rect width='200' height='240' fill='#e9dcc3'/>` +
      `<rect x='50' y='70' width='100' height='100' rx='6' fill='none' stroke='#9b2d20' stroke-width='6'/>` +
      `<text x='100' y='142' font-size='64' text-anchor='middle' fill='#9b2d20' font-family='serif'>${initial(h)}</text></svg>`);
  }

  function makeImg(h, cls) {
    const img = new Image();
    img.alt = h.name + " 사진";
    img.loading = "lazy";
    if (cls) img.className = cls;
    img.onerror = () => fallback(img, h);
    img.src = imgSrc(h);
    return img;
  }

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
    visible = HEROES.filter((h) =>
      current === "전체" ? true :
      current === "예시 인물" ? h.sample :
      current === "추가 인물" ? !h.sample :
      h.category === current);
    hint.textContent = CATEGORY_HINT[current] || "";
    grid.innerHTML = "";
    visible.forEach((h, i) => {
      const card = document.createElement("article");
      card.className = "card";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", h.name + " 자세히 보기");
      const fig = document.createElement("div");
      fig.className = "card-photo";
      fig.appendChild(makeImg(h));
      if (h.sample) fig.insertAdjacentHTML("beforeend", '<span class="badge sample-b">예시</span>');
      const body = document.createElement("div");
      body.className = "card-body";
      body.innerHTML = `<span class="tag">${h.category}</span>
        <h3 class="brush">${h.name}</h3>
        <p class="yrs">${h.years}</p>
        <p class="ttl">${h.title}</p>`;
      card.append(fig, body);
      const open = () => openModal(i);
      card.onclick = open;
      card.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
      grid.appendChild(card);
    });
  }

  function openModal(i) {
    openIdx = (i + visible.length) % visible.length;
    const h = visible[openIdx];
    const im = $("#m-img");
    im.onerror = () => fallback(im, h);
    im.src = imgSrc(h);
    im.alt = h.name + " 사진";
    $("#m-credit").textContent = "사진: " + h.photoCredit;
    $("#m-cat").textContent = h.category;
    $("#m-name").textContent = h.name;
    $("#m-hanja").textContent = `${h.hanja} · ${h.years}`;
    $("#m-title").textContent = h.title;
    $("#m-summary").textContent = h.summary;
    $("#m-efforts").innerHTML = h.efforts.map((e) => `<li>${e}</li>`).join("");
    $("#m-events").textContent = h.events;
    $("#m-meaning").textContent = h.meaning;
    $("#m-place").textContent = h.place;
    modal.hidden = false;
    document.body.classList.add("lock");
    modal.querySelector(".modal-card").scrollTop = 0;
    history.replaceState(null, "", "#" + h.id);
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("lock");
    history.replaceState(null, "", location.pathname + location.search + "#heroes");
  }

  modal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeModal(); });
  $("#m-prev").onclick = () => openModal(openIdx - 1);
  $("#m-next").onclick = () => openModal(openIdx + 1);
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") openModal(openIdx - 1);
    if (e.key === "ArrowRight") openModal(openIdx + 1);
  });

  renderFilters();
  renderGrid();

  // 주소에 #id 가 있으면 바로 해당 인물 열기
  const hash = decodeURIComponent(location.hash.slice(1));
  const idx = visible.findIndex((h) => h.id === hash);
  if (idx >= 0) openModal(idx);
})();

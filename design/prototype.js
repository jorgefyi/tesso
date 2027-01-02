// Shared behavior for the three sample screens. The theme and brand stay as you move between them.
{
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const store = { get: (key) => { try { return localStorage.getItem(`tesso-proto-${key}`); } catch { return null; } }, set: (key, value) => { try { localStorage.setItem(`tesso-proto-${key}`, value); } catch {} } };
  const root = document.documentElement;

  /**
   * Threads as an SVG: columns run down, rows cross over and under them.
   * `woven` is how many rows are done. Below it the columns hang loose, like cloth on a loom.
   */
  const weave = ({ cols, rows, woven = rows, size = 40, gap = 5, warp, weft }) => {
    const band = size - gap;
    const rect = (x, y, w, h, name) => `<rect class="${name}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    const out = [];
    for (let c = 0; c < cols; c++) out.push(rect(c * size + gap / 2, 0, band, rows * size, warp[c % warp.length]));
    for (let r = 0; r < woven; r++) {
      for (let c = -1; c < cols; c++) {
        if ((c + r) % 2 === 0) continue;
        const x = c * size + size - gap / 2;
        // One pass over a column, with a little of it showing in the gaps on both sides.
        out.push(rect(x - band - gap, r * size + gap / 2, band + gap * 2, band, weft[r % weft.length]));
        // Shade both ends, where the row goes under the next column.
        out.push(rect(x - band - gap, r * size + gap / 2, gap, band, "under"), rect(x, r * size + gap / 2, gap, band, "under"));
      }
    }
    return `<svg viewBox="0 0 ${cols * size} ${rows * size}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${out.join("")}</svg>`;
  };
  for (const mark of $$("[data-mark]")) mark.innerHTML = weave({ cols: 3, rows: 3, size: 20, gap: 4, warp: ["w1"], weft: ["w3"] });
  for (const art of $$("[data-empty]")) art.innerHTML = weave({ cols: 7, rows: 5, woven: 2, size: 20, gap: 5, warp: ["w3"], weft: ["w1"] });
  for (const loom of $$("[data-loom]")) {
    loom.innerHTML = weave({ cols: 15, rows: 20, woven: 12, size: 48, gap: 6, warp: ["w1", "w1", "w5", "w1", "w1", "w3", "w4", "w3"], weft: ["w2", "w2", "w3", "w4", "w3", "w2", "w2", "w1", "w1"] });
  }

  const apply = (theme, brand) => {
    root.classList.toggle("dark", theme === "dark");
    root.dataset.brand = brand;
    store.set("theme", theme);
    store.set("color", brand);
    for (const button of $$("[data-theme-set]")) button.setAttribute("aria-pressed", button.dataset.themeSet === theme);
    for (const button of $$("[data-brand-set]")) button.setAttribute("aria-pressed", button.dataset.brandSet === brand);
  };
  const here = location.pathname.split("/").pop() || "invoices.html";
  const review = document.createElement("nav");
  review.className = "review";
  review.setAttribute("aria-label", "Prototype review");
  review.innerHTML = `<div><span>Prototype, sample data</span>${[["sign-in.html", "Sign in"], ["invoices.html", "Invoices"], ["settings.html", "Settings"]].map(([href, text]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${text}</a>`).join("")}</div>
    <div><span>Theme</span><button data-theme-set="light">Light</button><button data-theme-set="dark">Dark</button></div>
    <div><span>Brand</span><button data-brand-set="ink">Ink</button><button data-brand-set="woad">Blue</button><button data-brand-set="plum">Plum</button></div>`;
  document.body.append(review);
  const query = new URLSearchParams(location.search);
  let theme = query.get("theme") ?? store.get("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  let brand = query.get("brand") ?? store.get("color") ?? "ink";
  apply(theme, brand);
  review.addEventListener("click", ({ target }) => {
    theme = target.dataset.themeSet ?? theme;
    brand = target.dataset.brandSet ?? brand;
    apply(theme, brand);
  });

  const icon = (name) => `<span class="tesso-icon tesso-icon-${name}" aria-hidden="true"></span>`;
  const toast = (title, body) => {
    const toaster = $(".tesso-toaster");
    const item = document.createElement("div");
    item.className = "tesso-toast";
    item.innerHTML = `${icon("circle-check")}<div><p class="tesso-toast-title"></p><p class="tesso-toast-body"></p></div><button type="button" class="tesso-button tesso-button-quiet tesso-button-sm tesso-button-icon" aria-label="Dismiss">${icon("x")}</button>`;
    $(".tesso-toast-title", item).textContent = title;
    $(".tesso-toast-body", item).textContent = body;
    $("button", item).addEventListener("click", () => item.remove());
    toaster.append(item);
    setTimeout(() => item.remove(), 5000);
  };
  for (const button of $$("[data-opens]")) button.addEventListener("click", () => $(`#${button.dataset.opens}`).showModal());
  for (const button of $$("[data-closes]")) button.addEventListener("click", () => button.closest("dialog").close());

  if ($("#rows")) invoices();
  if ($("#settings")) settings();
  if ($("#signin")) signIn();

  function invoices() {
    const today = "2027-01-02";
    const data = [
      ["INV-1048", "Atlas Cycles", "2026-12-30", "2027-01-29", 184000, "Sent"],
      ["INV-1047", "Copper & Pine", "2026-12-28", "2027-01-27", 47500, "Draft"],
      ["INV-1046", "Juniper Books", "2026-12-22", "2027-01-21", 92000, "Paid"],
      ["INV-1045", "Harbor Ceramics", "2026-12-18", "2027-01-17", 326000, "Sent"],
      ["INV-1044", "Morrow Coffee", "2026-12-15", "2027-01-14", 91025, "Paid"],
      ["INV-1043", "Field Notes Press", "2026-12-11", "2027-01-10", 158000, "Sent"],
      ["INV-1042", "Lantern Theatre", "2026-12-04", "2026-12-28", 240000, "Overdue"],
      ["INV-1041", "Atlas Cycles", "2026-12-02", "2027-01-01", 64000, "Overdue"],
      ["INV-1040", "Oak Street Clinic", "2026-11-30", "2026-12-30", 412000, "Paid"],
      ["INV-1039", "Tidewater Supply", "2026-11-24", "2026-12-24", 78050, "Overdue"],
      ["INV-1038", "Juniper Books", "2026-11-20", "2026-12-20", 92000, "Paid"],
      ["INV-1037", "Copper & Pine", "2026-11-17", "2026-12-17", 130500, "Paid"],
      ["INV-1036", "Harbor Ceramics", "2026-11-12", "2026-12-12", 285000, "Paid"],
      ["INV-1035", "Bright Kiln Studio", "2026-11-06", "2026-12-06", 56000, "Paid"],
      ["INV-1034", "Lantern Theatre", "2026-11-03", "2026-12-03", 240000, "Paid"],
    ].map(([id, customer, issued, due, cents, status]) => ({ id, customer, issued, due, cents, status }));
    const tone = { Paid: "success", Overdue: "danger", Sent: "info", Draft: "" };
    const money = (cents) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
    const date = (iso) => new Date(`${iso}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: iso.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" });
    const size = 8;
    let [tab, text, customer, page, sort, selected] = ["All", "", "", 0, { key: "issued", down: true }, new Set()];
    let acting = null;

    const names = [...new Set(data.map((row) => row.customer))].sort();
    $("#customer").insertAdjacentHTML("beforeend", names.map((name) => `<option>${name.replace("&", "&amp;")}</option>`).join(""));

    const draw = () => {
      const counts = (name) => data.filter((row) => name === "All" || row.status === name).length;
      for (const button of $$(".tesso-tab")) {
        button.setAttribute("aria-selected", button.dataset.tab === tab);
        button.tabIndex = button.dataset.tab === tab ? 0 : -1;
        $(".tesso-tab-count", button).textContent = counts(button.dataset.tab);
      }
      const open = data.filter((row) => ["Sent", "Overdue"].includes(row.status));
      const late = open.filter((row) => row.status === "Overdue");
      const sum = (rows) => money(rows.reduce((total, row) => total + row.cents, 0));
      $("#summary").textContent = `${sum(open)} outstanding, ${sum(late)} of it overdue`;

      const found = data
        .filter((row) => (tab === "All" || row.status === tab) && (!customer || row.customer === customer) && `${row.id} ${row.customer}`.toLowerCase().includes(text))
        .sort((a, b) => (a[sort.key] < b[sort.key] ? -1 : a[sort.key] > b[sort.key] ? 1 : 0) * (sort.down ? -1 : 1));
      const pages = Math.max(1, Math.ceil(found.length / size));
      page = Math.min(page, pages - 1);
      const shown = found.slice(page * size, page * size + size);
      $("#rows").innerHTML = shown.map((row) => {
        const due = row.status === "Overdue" ? `<span class="late">${date(row.due)}</span>` : date(row.due);
        return `<tr aria-selected="${selected.has(row.id)}"><td class="check"><input type="checkbox" class="tesso-checkbox-input" aria-label="Select ${row.id}" data-select="${row.id}"${selected.has(row.id) ? " checked" : ""}></td>
          <th scope="row"><span class="name">${row.customer.replace("&", "&amp;")}</span><span class="sub">Due ${due}</span></th><td class="opt soft">${row.id}</td><td class="opt soft">${date(row.issued)}</td><td class="opt">${due}</td>
          <td><span class="tesso-badge ${tone[row.status] && `tesso-badge-${tone[row.status]}`}">${row.status}</span></td><td class="tesso-table-end">${money(row.cents)}</td>
          <td class="more"><button type="button" class="tesso-button tesso-button-quiet tesso-button-sm tesso-button-icon" aria-label="Actions for ${row.id}" aria-haspopup="menu" aria-expanded="false" data-menu="${row.id}">${icon("ellipsis")}</button></td></tr>`;
      }).join("");
      $("#table").hidden = $("#pages").hidden = found.length === 0;
      $("#empty").hidden = found.length > 0;
      for (const header of $$("[data-sort]")) {
        const on = header.dataset.sort === sort.key;
        if (on) header.setAttribute("aria-sort", sort.down ? "descending" : "ascending");
        else header.removeAttribute("aria-sort");
        $(".tesso-icon", header).className = `tesso-icon tesso-icon-${on ? (sort.down ? "arrow-down" : "arrow-up") : "chevrons-up-down"}`;
      }
      const chosen = shown.filter((row) => selected.has(row.id)).length;
      $("#all").checked = shown.length > 0 && chosen === shown.length;
      $("#all").indeterminate = chosen > 0 && chosen < shown.length;
      $("#range").textContent = `${page * size + 1} to ${page * size + shown.length} of ${found.length}`;
      $("#prev").disabled = page === 0;
      $("#next").disabled = page === pages - 1;
      $("#filters").hidden = selected.size > 0;
      $("#bulk").hidden = selected.size === 0;
      $("#chosen").textContent = `${selected.size} selected`;
      $("#all").dataset.ids = shown.map((row) => row.id).join(" ");
    };

    const pick = (next) => { tab = next; page = 0; draw(); $(`[data-tab="${next}"]`).focus(); };
    for (const button of $$(".tesso-tab")) button.addEventListener("click", () => pick(button.dataset.tab));
    $(".tesso-tab-list").addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      const all = $$(".tesso-tab").map((button) => button.dataset.tab);
      event.preventDefault();
      pick(all.at((all.indexOf(tab) + step) % all.length));
    });
    $("#search").addEventListener("input", ({ target }) => { text = target.value.trim().toLowerCase(); page = 0; draw(); });
    $("#customer").addEventListener("change", ({ target }) => { customer = target.value; page = 0; draw(); });
    $("#clear").addEventListener("click", () => { [tab, text, customer] = ["All", "", ""]; $("#search").value = $("#customer").value = ""; draw(); $("#search").focus(); });
    $("#prev").addEventListener("click", () => { page -= 1; draw(); });
    $("#next").addEventListener("click", () => { page += 1; draw(); });
    for (const header of $$("[data-sort]")) $("button", header).addEventListener("click", () => { sort = { key: header.dataset.sort, down: sort.key === header.dataset.sort ? !sort.down : false }; draw(); });
    $("#all").addEventListener("change", ({ target }) => { for (const id of target.dataset.ids.split(" ")) selected[target.checked ? "add" : "delete"](id); draw(); });
    $("#rows").addEventListener("change", ({ target }) => { const id = target.dataset.select; selected[target.checked ? "add" : "delete"](id); draw(); $(`[data-select="${id}"]`).focus(); });
    $("#deselect").addEventListener("click", () => { selected.clear(); draw(); });

    const menu = $("#row-menu");
    $("#rows").addEventListener("click", ({ target }) => {
      const button = target.closest("[data-menu]");
      if (!button) return;
      acting = button.dataset.menu;
      menu.showPopover();
      const at = button.getBoundingClientRect();
      const below = at.bottom + 4 + menu.offsetHeight < innerHeight - 56;
      menu.style.left = `${at.right - menu.offsetWidth}px`;
      menu.style.top = `${below ? at.bottom + 4 : at.top - 4 - menu.offsetHeight}px`;
      button.setAttribute("aria-expanded", "true");
      $("button", menu).focus();
    });
    menu.addEventListener("toggle", ({ newState }) => { if (newState === "closed") for (const button of $$("[data-menu]")) button.setAttribute("aria-expanded", "false"); });
    menu.addEventListener("keydown", (event) => {
      const items = $$("button", menu);
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      items.at((items.indexOf(document.activeElement) + step) % items.length).focus();
    });
    menu.addEventListener("click", ({ target }) => {
      const action = target.closest("button")?.dataset.action;
      if (!action) return;
      menu.hidePopover();
      const row = data.find(({ id }) => id === acting);
      if (action === "delete") { $("#delete-title").textContent = `Delete ${row.id}?`; $("#delete-text").textContent = `This removes the ${money(row.cents)} invoice to ${row.customer}. You can't undo it.`; $("#delete").showModal(); return; }
      if (action === "paid") { row.status = "Paid"; draw(); toast(`${row.id} marked as paid`, `${money(row.cents)} from ${row.customer}`); } else toast("Reminder sent", `${row.customer} gets an email about ${row.id}`);
    });
    $("#confirm-delete").addEventListener("click", () => { data.splice(data.findIndex(({ id }) => id === acting), 1); selected.delete(acting); $("#delete").close(); draw(); toast(`${acting} deleted`, "It no longer counts toward your totals"); });
    $("#bulk-paid").addEventListener("click", () => { const count = selected.size; for (const row of data) if (selected.has(row.id)) row.status = "Paid"; selected.clear(); draw(); toast(`${count} marked as paid`, "Your outstanding total is up to date"); });
    draw();
  }

  function settings() {
    const form = $("#settings");
    const check = () => {
      const bad = !/^\S+@\S+\.\S+$/.test($("#reply").value);
      $("#reply").setAttribute("aria-invalid", bad);
      $("#reply-error").hidden = !bad;
      return !bad;
    };
    const dirty = (on) => { $(".save").hidden = !on; };
    form.addEventListener("input", () => { dirty(true); if ($("#reply").getAttribute("aria-invalid") === "true") check(); });
    for (const control of $$(".tesso-switch-control")) control.addEventListener("click", () => { control.setAttribute("aria-checked", control.getAttribute("aria-checked") !== "true"); dirty(true); });
    $("#reply").addEventListener("blur", check);
    const switches = $$(".tesso-switch-control").map((control) => [control, control.getAttribute("aria-checked")]);
    $("#discard").addEventListener("click", () => { form.reset(); for (const [control, on] of switches) control.setAttribute("aria-checked", on); check(); dirty(false); });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!check()) { $("#reply").focus(); return; }
      const button = $("#save");
      button.setAttribute("aria-busy", "true");
      setTimeout(() => { button.removeAttribute("aria-busy"); dirty(false); toast("Settings saved", "New invoices use them from now on"); }, 700);
    });
  }

  function signIn() {
    $("#signin").addEventListener("submit", (event) => {
      event.preventDefault();
      const empty = [["#email", /^\S+@\S+\.\S+$/], ["#password", /./]].filter(([id, rule]) => {
        const bad = !rule.test($(id).value);
        $(id).setAttribute("aria-invalid", bad);
        $(`${id}-error`).hidden = !bad;
        return bad;
      });
      if (empty.length) { $(empty[0][0]).focus(); return; }
      $("#go").setAttribute("aria-busy", "true");
      setTimeout(() => { location.href = "invoices.html"; }, 600);
    });
  }
}

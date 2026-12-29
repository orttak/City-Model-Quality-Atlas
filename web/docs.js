/** Shows a file of the repository inside the page: Markdown laid out, everything else as text, with buttons to copy and to download. */
const SHOWN = 200000; // shortcut: longer files are cut on screen, copy and download still take all; raise it if somebody needs to read one

/** h: the element helper of app.js. root: URL of the repository. go: path and heading to an address in this page. table: the table helper of app.js. */
export function documents({ h, root, go, table }) {
  const copy = (text, label = "Copy") => {
    const button = h("button", { type: "button", onclick: async () => {
      try { await navigator.clipboard.writeText(text); }
      catch { // no clipboard access over plain http from another computer
        const box = h("textarea", { style: "position:fixed;opacity:0" });
        box.value = text; document.body.append(box); box.select();
        const done = document.execCommand("copy"); box.remove();
        if (!done) { button.textContent = "Copying is blocked, select the text"; return; }
      }
      button.textContent = "Copied"; setTimeout(() => button.textContent = label, 1500);
    } }, label);
    return button;
  };
  const inside = url => url.href.startsWith(root.href) ? decodeURIComponent(url.pathname.slice(root.pathname.length)) : null;
  const slug = text => text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-"); // as GitHub does it

  /** Markdown in the forms this repository uses. Text goes in as text, so HTML in a file stays text. */
  function markdown(text, path) {
    const link = (target, content) => {
      const url = new URL(target, new URL(path, root)), own = inside(url);
      return own !== null ? h("a", { href: go(own, url.hash.slice(1)) }, content) : /^https?:$/.test(url.protocol) ? h("a", { href: url.href }, content) : h("span", content);
    };
    const inline = s => s.split(/(`[^`]+`|\*\*.+?\*\*|\[[^\]]+\]\([^)]+\)|<https?:[^>]+>)/).map(x => {
      if (/^`.+`$/.test(x)) return h("code", x.slice(1, -1));
      if (/^\*\*.+\*\*$/.test(x)) return h("strong", inline(x.slice(2, -2)));
      if (/^<http.+>$/.test(x)) return link(x.slice(1, -1), x.slice(1, -1));
      const m = x.match(/^\[(.+)\]\((.+)\)$/);
      return m ? link(m[2], inline(m[1])) : x;
    });
    const lines = text.split(/\r?\n/), out = [], item = /^(?:[-*]|\d+\.) +/, block = /^(?:```|#+ |\||[-*] |\d+\. )/;
    const take = test => { const from = i; do i++; while (i < lines.length && test(lines[i])); return lines.slice(from, i); };
    let i = 0;
    while (i < lines.length) {
      const l = lines[i], head = l.match(/^(#+) (.*)/);
      if (!l.trim()) i++;
      else if (l.startsWith("```")) { const code = take(x => !x.startsWith("```")).slice(1).join("\n"); i++; out.push(h("div.code", copy(code), h("pre", code))); }
      else if (head) { i++; const title = inline(head[2]), el = h(`h${Math.min(head[1].length, 4)}`, title); el.dataset.slug = slug(el.textContent); out.push(el); }
      else if (l.startsWith("|")) {
        const [first, , ...rows] = take(x => x.startsWith("|")).map(x => x.trim().slice(1, -1).split("|").map(c => inline(c.trim())));
        out.push(table(first, rows));
      } else if (item.test(l)) {
        const items = [];
        for (const x of take(x => item.test(x) || /^\s+\S/.test(x))) item.test(x) ? items.push([x.replace(item, "")]) : items.at(-1).push(x.replace(/^ {1,3}/, ""));
        out.push(h(/^\d/.test(l) ? "ol" : "ul.plain", /^\d/.test(l) && { start: parseInt(l) }, items.map(x => h("li", x.length > 1 ? markdown(x.join("\n"), path) : inline(x[0])))));
      } else out.push(h("p", inline(take(x => x.trim() && !block.test(x)).join(" "))));
    }
    return out;
  }

  return async function page(path, heading) {
    const url = new URL(path, root);
    if (inside(url) === null) throw new Error("not a file of the Atlas");
    const answer = await fetch(url);
    if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
    const text = await answer.text(), name = path.split("/").pop(), laidOut = name.endsWith(".md") ? markdown(text, path) : null;
    const bar = h("div.filebar", h("code", path), copy(text, laidOut ? "Copy as Markdown" : "Copy"), h("a.button", { href: url.href, download: name }, "Download"));
    const start = () => heading && document.querySelector(`main [data-slug="${CSS.escape(heading)}"]`)?.scrollIntoView();
    if (laidOut) { const top = laidOut[0]?.tagName === "H1" ? laidOut.splice(0, 1) : [h("h1", name)]; return [[top, bar, h("div.toc"), laidOut], start]; }
    return [[h("h1", name), bar, text.length > SHOWN && h("p.dim", "Only the beginning is shown. Copy and download take the whole file."), h("pre.whole", text.slice(0, SHOWN))], start];
  };
}

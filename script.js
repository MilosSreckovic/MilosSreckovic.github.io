{
  document.documentElement.classList.add("js");

  // Mobile menu
  const menu = document.getElementById("menu");
  const nav = document.getElementById("nav");
  const setMenu = (open) => {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "Close" : "Menu";
  };
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); }
  });

  // Team cards, built from team.js
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  for (const p of TEAM) {
    const card = el("article", "person");
    const fallback = () => {
      const d = el("div", "pic", initials(p.name));
      d.setAttribute("aria-hidden", "true");
      return d;
    };
    if (p.photo) {
      const img = el("img", "pic");
      img.alt = p.name;
      img.addEventListener("error", () => img.replaceWith(fallback()));
      img.src = p.photo;
      card.append(img);
    } else {
      card.append(fallback());
    }
    const txt = el("div", "txt");
    txt.append(el("h3", "", p.name), el("p", "role", p.role));
    if (p.bio) txt.append(el("p", "bio", p.bio));
    if (p.skills?.length) {
      const ul = el("ul");
      for (const s of p.skills) ul.append(el("li", "", s));
      txt.append(ul);
    }
    const go = el("p", "go");
    for (const [label, url] of [["LinkedIn", p.linkedin], ["Website", p.website]]) {
      if (!url) continue;
      const a = el("a", "", label);
      a.href = url;
      a.setAttribute("aria-label", `${label}, ${p.name}`);
      go.append(a);
    }
    if (go.children.length) txt.append(go);
    card.append(txt);
    document.getElementById("people").append(card);
  }

  // Contact details, from config.js
  for (const a of document.querySelectorAll(".mail")) {
    a.href = `mailto:${CONTACT.email}`;
    a.textContent = CONTACT.email;
  }

  // Request form
  const form = document.getElementById("brief");
  const done = document.getElementById("done");
  const send = form.querySelector("[type=submit]");
  const checks = [
    ["name", (v) => (v ? "" : "Please enter your name.")],
    ["email", (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Please enter an email we can reply to.")],
    ["message", (v) => (v ? "" : "Please add a few words about the product.")],
  ];
  const errorBox = (f) => document.getElementById(f.getAttribute("aria-describedby"));
  const check = (name, rule) => {
    const f = form.elements[name];
    const msg = rule(f.value.trim());
    f.setAttribute("aria-invalid", String(Boolean(msg)));
    errorBox(f).textContent = msg;
    return msg ? f : null;
  };
  // Once a field is marked, clear the message as soon as it is fixed
  for (const [name, rule] of checks) {
    form.elements[name].addEventListener("input", (e) => {
      if (e.target.getAttribute("aria-invalid") === "true") check(name, rule);
    });
  }

  const summary = () => {
    const d = new FormData(form);
    const rows = [
      ["What to test", d.getAll("product").join(", ")],
      ["Services", d.getAll("service").join(", ")],
      ["When", d.get("timing")],
      ["Name", d.get("name")],
      ["Email", d.get("email")],
      ["Company", d.get("company")],
      ["Link", d.get("link")],
    ];
    return rows.filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}: ${v.trim()}`).join("\n")
      + `\n\n${d.get("message").trim()}`;
  };
  const show = (title, text, body) => {
    done.querySelector("h3").textContent = title;
    done.querySelector("p").textContent = text;
    done.querySelector("pre").textContent = body;
    done.querySelector(".actions").hidden = !body;
    done.querySelector(".actions").style.display = body ? "" : "none";
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: "center" });
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const bad = checks.map(([n, r]) => check(n, r)).filter(Boolean);
    if (bad.length) { bad[0].focus(); return; }
    if (form.elements._gotcha.value) return; // spam bot

    const text = summary();
    const company = form.elements.company.value.trim() || form.elements.name.value.trim();
    const subject = `Testing request: ${company}`;

    if (!CONTACT.endpoint) {
      show("One more step: send the email", `Your email app should open with this message ready. If it does not, copy it and send it to ${CONTACT.email}.`, text);
      location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      return;
    }
    send.disabled = true;
    send.textContent = "Sending...";
    try {
      const r = await fetch(CONTACT.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ subject, email: form.elements.email.value.trim(), message: text }),
      });
      if (!r.ok) throw new Error(r.status);
      show("Request sent", "Thank you. We will read it and reply to your email.", "");
      form.reset();
    } catch {
      show("The request was not sent", `Something went wrong on our side. Copy your message and send it to ${CONTACT.email}.`, text);
    }
    send.disabled = false;
    send.textContent = "Send request";
  });

  document.getElementById("back").addEventListener("click", () => {
    done.hidden = true;
    form.hidden = false;
    form.elements.message.focus();
  });
  const copy = document.getElementById("copy");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(done.querySelector("pre").textContent);
      copy.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(done.querySelector("pre"));
      copy.textContent = "Press Ctrl+C";
    }
    setTimeout(() => { copy.textContent = "Copy message"; }, 2500);
  });
}

// UI-only. Content is SSR'd by Zola — no data, no templates.

// Theme toggle (system default, persisted override)
const themeToggle = document.getElementById("themeToggle");
const themeMeta = document.querySelector('meta[name="color-scheme"]');
const mqlDark = matchMedia("(prefers-color-scheme: dark)");
function themeOverride() {
  try { const t = localStorage.getItem("theme"); return t === "light" || t === "dark" ? t : null; } catch (e) { return null; }
}
function applyTheme() {
  const o = themeOverride();
  if (themeMeta) themeMeta.content = o || "light dark";
  document.documentElement.dataset.theme = o || (mqlDark.matches ? "dark" : "light");
}
function setThemeOverride(o) {
  try {
    if (o) localStorage.setItem("theme", o);
    else localStorage.removeItem("theme");
  } catch (e) {}
  applyTheme();
}
themeToggle?.addEventListener("click", () => {
  const rendered = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const target = rendered === "dark" ? "light" : "dark";
  setThemeOverride(target === (mqlDark.matches ? "dark" : "light") ? null : target);
});
mqlDark.addEventListener("change", () => { if (!themeOverride()) applyTheme(); });
window.addEventListener("storage", e => { if (e.key === "theme") applyTheme(); });

// Active menu item: underline follows the section in view and the last click.
const navButtons = document.querySelectorAll(".nav-links button[data-scroll], .mobile-menu button[data-scroll]");
function setActiveNav(id) {
  navButtons.forEach(b => {
    const active = b.dataset.scroll === id;
    b.classList.toggle("active", active);
    if (active) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
}
if ("IntersectionObserver" in window) {
  const spy = new IntersectionObserver(entries => {
    const current = entries.filter(e => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (current) setActiveNav(current.target.id);
  }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
  document.querySelectorAll("main section[id]").forEach(section => spy.observe(section));
}

// Smooth scroll + close mobile menu
document.querySelectorAll("[data-scroll]").forEach(btn => {
  btn.addEventListener("click", () => {
    const id = btn.getAttribute("data-scroll");
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth" });
    setActiveNav(id);
    setMobileMenu(false);
  });
});

// Mobile menu toggle
const mobileToggle = document.getElementById("mobileToggle");
const mobileMenu = document.getElementById("mobileMenu");
function setMobileMenu(open) {
  if (!mobileToggle || !mobileMenu) return;
  mobileMenu.classList.toggle("open", open);
  mobileToggle.setAttribute("aria-expanded", String(open));
  mobileToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
mobileToggle?.addEventListener("click", () => {
  setMobileMenu(!mobileMenu.classList.contains("open"));
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && mobileMenu?.classList.contains("open")) {
    setMobileMenu(false);
    mobileToggle?.focus();
  }
});
matchMedia("(min-width: 768px)").addEventListener("change", e => {
  if (e.matches) setMobileMenu(false);
});

// Decorative hero animation: show only the first frame for reduced-motion users.
const heroLottie = document.querySelector("dotlottie-player");
if (heroLottie && matchMedia("(prefers-reduced-motion: reduce)").matches) heroLottie.removeAttribute("autoplay");

// Work filters (DOM already SSR'd)
const workGrid = document.getElementById("workGrid");
const filters = document.getElementById("filters");
const filterStatus = document.getElementById("filterStatus");
filters?.addEventListener("click", e => {
  const btn = e.target.closest(".filter");
  if (!btn) return;
  filters.querySelectorAll(".filter").forEach(f => {
    const active = f === btn;
    f.classList.toggle("active", active);
    f.setAttribute("aria-pressed", String(active));
  });
  const cat = btn.dataset.filter;
  let shown = 0;
  workGrid.querySelectorAll(".project-card").forEach(card => {
    const visible = cat === "All" || card.dataset.category === cat;
    card.style.display = visible ? "" : "none";
    if (visible) shown++;
  });
  if (filterStatus) filterStatus.textContent = `${shown} project${shown === 1 ? "" : "s"} shown`;
});

// Testimonial slider (slides SSR'd; dots SSR'd)
const track = document.getElementById("testimonialTrack");
const dots = document.getElementById("testimonialDots");
let current = 0;
const slideCount = track ? track.children.length : 0;
function go(i) {
  current = (i + slideCount) % slideCount;
  track.style.transform = `translateX(-${current * 100}%)`;
  dots?.querySelectorAll("button").forEach((b, j) => {
    const active = j === current;
    b.classList.toggle("active", active);
    if (active) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
}
dots?.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => go(i)));
if (slideCount > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => go(current + 1), 4000);

// Contact form -> /api/contact (Netlify edge function) or EmailJS (static/GitHub Pages)
const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");
const formSubmit = document.getElementById("formSubmit");

contactForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const say = (msg, kind = "") => {
    formStatus.textContent = msg;
    formStatus.className = "form-note" + (kind ? " " + kind : "");
  };
  const field = id => document.getElementById(id).value;
  // Surface the real cause instead of one generic message for every failure.
  const explain = (res, data) => {
    if (data?.error) return data.error;
    if (res.status === 404) return "Not deployed yet — endpoint missing.";
    if (res.status === 401 || res.status === 403) return "Blocked by auth. Try again.";
    if (res.status === 429) return "Too many attempts. Wait a minute.";
    return `Send failed (${res.status}).`;
  };
  say("Sending…");
  formSubmit.disabled = true;
  try {
    const payload = {
      name: field("name"),
      email: field("email"),
      message: field("message"),
      chulo_hp: field("chulo_hp"),
    };
    const emailjs = {
      service: contactForm.dataset.emailjsService,
      template: contactForm.dataset.emailjsTemplate,
      key: contactForm.dataset.emailjsPublicKey,
    };
    let res, data;
    if (emailjs.service || emailjs.template || emailjs.key) {
      if (payload.chulo_hp) { contactForm.reset(); say("Sent - we'll reply soon.", "ok"); return; }
      if (!emailjs.service || !emailjs.template || !emailjs.key
        || emailjs.service.startsWith("YOUR_") || emailjs.template.startsWith("YOUR_") || emailjs.key.startsWith("YOUR_")) {
        throw new Error("Email form is not configured yet.");
      }
      res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          service_id: emailjs.service,
          template_id: emailjs.template,
          user_id: emailjs.key,
          template_params: { ...payload, from_name: payload.name, reply_to: payload.email },
        }),
      });
      data = await res.text().catch(() => "");
      if (!res.ok) throw new Error(data || explain(res, null));
    } else {
      res = await fetch(contactForm.getAttribute("action"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(explain(res, data));
    }
    contactForm.reset();
    say("Sent - we'll reply soon.", "ok");
  } catch (err) {
    say(err.message || "Could not send. Please try again.", "err");
  } finally {
    formSubmit.disabled = false;
  }
});

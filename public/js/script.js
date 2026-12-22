/* ==========================================================================
   Yashika Lanjewar — site behaviour
   Every feature checks for its own markup, so one script serves every page.
   ========================================================================== */
import { REGIONS, PROJECTS } from "./config.js";
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
/* ---------- Dialogs: menu, buy, project, lightbox ---------- */
// Any [data-dialog-open="id"] opens <dialog id="id">; [data-dialog-close] closes its dialog.
// Native <dialog> gives us focus trapping, Escape to close and focus return.
function initDialogs() {
    $$("[data-dialog-open]").forEach((trigger) => {
        trigger.addEventListener("click", (event) => {
            const dialog = document.getElementById(trigger.dataset.dialogOpen ?? "");
            if (dialog instanceof HTMLDialogElement) {
                event.preventDefault();
                dialog.showModal();
                trigger.setAttribute('aria-expanded', 'true');
                document.dispatchEvent(new CustomEvent('site:dialog_open', { detail: { dialog_id: dialog.id } }));
            }
        });
    });
    $$("dialog").forEach((dialog) => {
        $$("[data-dialog-close]", dialog).forEach((btn) => btn.addEventListener("click", () => dialog.close()));
        // Click on the dimmed backdrop (outside the content) closes it.
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog)
                dialog.close();
        });
        // Stop the page behind from scrolling while a dialog is open.
        dialog.addEventListener("close", () => {
            $$('[data-dialog-open]', document).filter((trigger) => trigger.dataset.dialogOpen === dialog.id)
                .forEach((trigger) => trigger.setAttribute('aria-expanded', 'false'));
            if (!document.querySelector("dialog[open]"))
                document.body.style.overflow = "";
        });
        new MutationObserver(() => {
            if (dialog.open)
                document.body.style.overflow = "hidden";
        }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
    });
    // Links inside the phone menu close it before navigating (helps with in-page anchors).
    const menu = $("#menu");
    menu?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.close()));
}
/* ---------- Buy overlay ---------- */
// Guess the visitor's region so most people need just one tap.
function detectRegion() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    if (tz === "Asia/Tokyo")
        return "jp";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta")
        return "in";
    if (tz === "Europe/London")
        return "uk";
    if (tz.startsWith("America/") && !tz.includes("Sao_Paulo") && !tz.includes("Argentina"))
        return "us";
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith("ja"))
        return "jp";
    if (lang.endsWith("-in"))
        return "in";
    if (lang === "en-gb")
        return "uk";
    if (lang === "en-us")
        return "us";
    return "row";
}
function setStoreLink(anchor, label, link) {
    if (link.url) {
        anchor.href = link.url;
        anchor.classList.remove("is-disabled");
        anchor.removeAttribute("aria-disabled");
        anchor.removeAttribute("tabindex");
        anchor.textContent = label;
    }
    else {
        anchor.removeAttribute("href");
        anchor.classList.add("is-disabled");
        anchor.setAttribute("aria-disabled", "true");
        anchor.setAttribute("tabindex", "-1");
        anchor.textContent = `${label} · soon`;
    }
}
function initBuy() {
    const dialog = $("#buy");
    if (!dialog)
        return;
    const chips = $$("[data-region]", dialog);
    const paper = $('[data-format="paperback"]', dialog);
    const ebook = $('[data-format="ebook"]', dialog);
    const note = $("[data-buy-note]", dialog);
    if (!paper || !ebook || !note)
        return;
    const select = (id) => {
        const region = REGIONS.find((r) => r.id === id) ?? REGIONS[REGIONS.length - 1];
        chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.region === region.id)));
        setStoreLink(paper, "Paperback", region.paperback);
        setStoreLink(ebook, "eBook", region.ebook);
        const paperText = region.paperback.url
            ? `Paperback via ${region.paperback.store}`
            : `Paperback on ${region.paperback.store} coming soon`;
        note.textContent = `${paperText} · eBook via ${region.ebook.store}`;
        try {
            localStorage.setItem("region", region.id);
        }
        catch { /* storage may be blocked */ }
    };
    chips.forEach((chip) => chip.addEventListener("click", () => select(chip.dataset.region)));
    let saved = null;
    try {
        saved = localStorage.getItem("region");
    }
    catch { /* ignore */ }
    select((REGIONS.some((r) => r.id === saved) ? saved : detectRegion()));
}
/* ---------- Work overlay ---------- */
function renderProject(dialog, project) {
    dialog.dataset.projectId = project.id;
    const set = (sel, text) => {
        const el = $(sel, dialog);
        if (el)
            el.textContent = text;
    };
    set("[data-project-kind]", project.kind);
    set("[data-project-title]", project.title);
    set("[data-project-desc]", project.description);
    const chips = $("[data-project-stack]", dialog);
    if (chips) {
        chips.replaceChildren(...project.stack.map((name) => {
            const li = document.createElement("li");
            li.className = "chip";
            li.textContent = name;
            return li;
        }));
    }
    const links = $("[data-project-links]", dialog);
    const soon = $("[data-project-soon]", dialog);
    const demo = $("[data-project-demo]", dialog);
    const source = $("[data-project-source]", dialog);
    if (links && soon) {
        links.hidden = !!project.comingSoon;
        soon.hidden = !project.comingSoon;
    }
    if (demo) {
        demo.hidden = !project.demoUrl;
        if (project.demoUrl)
            demo.href = project.demoUrl;
    }
    if (source) {
        source.hidden = !project.sourceUrl;
        if (project.sourceUrl)
            source.href = project.sourceUrl;
    }
    const media = $("[data-project-media]", dialog);
    if (media) {
        media.hidden = !project.image;
        if (project.image) {
            const img = document.createElement("img");
            img.src = project.image;
            img.alt = project.imageAlt ?? `${project.title} screenshot`;
            media.replaceChildren(img);
        }
        else {
            media.replaceChildren();
        }
    }
}
function initWork() {
    const dialog = $("#project");
    if (!dialog)
        return;
    $$("[data-project]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const project = PROJECTS[btn.dataset.project ?? ""];
            if (!project)
                return;
            renderProject(dialog, project);
            dialog.showModal();
            document.dispatchEvent(new CustomEvent('site:dialog_open', { detail: { dialog_id: dialog.id } }));
        });
    });
}
/* ---------- Photography lightbox ---------- */
function initLightbox() {
    const dialog = $("#lightbox");
    if (!dialog)
        return;
    const photo = $(".lightbox__photo", dialog);
    if (!photo)
        return;
    $$(".gallery__item").forEach((item) => {
        const thumbnail = $("img", item);
        if (!thumbnail)
            return;
        item.addEventListener("click", () => {
            photo.src = thumbnail.currentSrc || thumbnail.src;
            photo.alt = thumbnail.alt;
            dialog.showModal();
            document.dispatchEvent(new CustomEvent('site:dialog_open', { detail: { dialog_id: dialog.id } }));
        });
    });
}
/* ---------- Contact form ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function initContact() {
    const form = $("#contact-form");
    const sent = $("#contact-sent");
    if (!form || !sent)
        return;
    const status = $("[data-form-status]", form);
    const submit = $('button[type="submit"]', form);
    const fieldError = (input, message) => {
        const err = document.getElementById(`${input.id}-error`);
        input.setAttribute("aria-invalid", message ? "true" : "false");
        if (err)
            err.textContent = message;
    };
    const validate = () => {
        const name = form.elements.namedItem("name");
        const email = form.elements.namedItem("email");
        const message = form.elements.namedItem("message");
        fieldError(name, name.value.trim() ? "" : "Add your name so I know who’s writing.");
        fieldError(email, EMAIL_RE.test(email.value.trim()) ? "" : "Add an email address I can reply to.");
        fieldError(message, message.value.trim() ? "" : "Write a short message.");
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        firstInvalid?.focus();
        return !firstInvalid;
    };
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (status)
            status.textContent = "";
        if (!validate() || !submit)
            return;
        submit.disabled = true;
        submit.textContent = "Sending…";
        try {
            // Works with Formspree, Getform, Basin, or your own endpoint that accepts form data.
            const endpoint = form.action;
            if (!endpoint || endpoint.includes("YOUR_FORM_ID")) {
                if (status)
                    status.textContent = "The contact form is currently unavailable.";
                return;
            }
            else {
                const res = await fetch(endpoint, {
                    method: "POST",
                    body: new FormData(form),
                    headers: { Accept: "application/json" },
                });
                if (!res.ok)
                    throw new Error(`Request failed: ${res.status}`);
            }
            form.reset();
            document.dispatchEvent(new CustomEvent('contact:sent'));
            form.hidden = true;
            sent.hidden = false;
            sent.querySelector("h2")?.focus();
        }
        catch {
            if (status)
                status.textContent = "Your message didn’t send. Check your connection and try again, or email me directly.";
        }
        finally {
            submit.disabled = false;
            submit.textContent = "Send message";
        }
    });
    // Clear a field's error as soon as it's fixed.
    form.addEventListener("input", (e) => {
        const t = e.target;
        if (t.getAttribute("aria-invalid") === "true" && t.value.trim())
            fieldError(t, "");
    });
    $("[data-send-another]", sent)?.addEventListener("click", () => {
        sent.hidden = true;
        form.hidden = false;
        form.elements.namedItem("name")?.focus();
    });
}
/* ---------- Small things ---------- */
function initYear() {
    // The footer year is rendered by the {{year}} helper; this keeps it fresh on long-cached pages.
    $$("[data-year]").forEach((el) => (el.textContent = String(new Date().getFullYear())));
}
initDialogs();
initBuy();
initWork();
initLightbox();
initContact();
initYear();

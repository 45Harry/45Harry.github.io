(function setupSupabaseAuth() {
    "use strict";
    var gate = document.getElementById("auth-gate");
    var shell = document.getElementById("studio-shell");
    var form = document.getElementById("login-form");
    var message = document.getElementById("auth-message");
    var config = window.PORTFOLIO_SUPABASE;
    var configured = config && config.url && config.url.indexOf("YOUR_PROJECT_REF") === -1 && config.publishableKey && config.publishableKey.indexOf("REPLACE_WITH") === -1;

    function setMessage(text, error) {
        message.textContent = text;
        message.classList.toggle("is-error", Boolean(error));
    }
    if (!configured || !window.supabase) {
        document.getElementById("auth-title").innerHTML = "Connect your<br><em>Supabase project.</em>";
        document.getElementById("auth-copy").textContent = "Add your project URL and publishable key to supabase-config.js, then follow CMS.md to create the database tables and owner login.";
        setMessage("Supabase setup is needed before signing in.", true);
        return;
    }

    var client = window.supabase.createClient(config.url, config.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    var currentUser = null;
    var approved = false;

    async function buildPreview(pageHtml) {
        var response = await fetch("/index.html", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load the portfolio preview.");
        var fullHtml = await response.text();
        var parsed = new DOMParser().parseFromString(fullHtml, "text/html");
        var page = parsed.querySelector(".page");
        if (!page) throw new Error("The portfolio page wrapper is missing.");
        var content = parsed.createElement("div");
        content.innerHTML = pageHtml;
        content.querySelectorAll(".footer-photo, .footer-shade, .footer-credit").forEach(function (element) { element.remove(); });
        page.innerHTML = content.innerHTML;
        var previewMarker = parsed.createElement("script");
        previewMarker.textContent = "window.__CMS_PREVIEW__=true;";
        previewMarker.setAttribute("data-cms-preview", "true");
        parsed.head.appendChild(previewMarker);
        var base = parsed.createElement("base");
        base.href = window.location.origin + "/";
        base.setAttribute("data-cms-preview", "true");
        parsed.head.prepend(base);
        document.getElementById("site-preview").srcdoc = "<!doctype html>" + parsed.documentElement.outerHTML;
    }

    async function enterStudio(user) {
        setMessage("Checking your editor access…");
        var access = await client.from("cms_admins").select("user_id").eq("user_id", user.id).maybeSingle();
        if (access.error || !access.data) {
            await client.auth.signOut();
            throw new Error("This account is not on the CMS owner list. Add its user ID to cms_admins in Supabase.");
        }
        currentUser = user;
        approved = true;
        var content = await client.from("portfolio_content").select("page_html").eq("id", "home").eq("is_published", true).maybeSingle();
        if (content.error) throw content.error;
        if (content.data && content.data.page_html) await buildPreview(content.data.page_html);
        gate.hidden = true;
        shell.hidden = false;
        document.getElementById("last-saved").textContent = content.data ? "Connected to Supabase · published content" : "Connected · save your first version";
    }

    form.hidden = false;
    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        var button = form.querySelector("button[type=submit]");
        button.disabled = true;
        setMessage("Signing in…");
        try {
            var result = await client.auth.signInWithPassword({ email: document.getElementById("login-email").value.trim(), password: document.getElementById("login-password").value });
            if (result.error) throw result.error;
            await enterStudio(result.data.user);
        } catch (error) { setMessage(error.message || "Sign in failed.", true); }
        finally { button.disabled = false; }
    });
    document.getElementById("signout-button").addEventListener("click", async function () { await client.auth.signOut(); location.reload(); });
    client.auth.onAuthStateChange(function (event, session) {
        if (event === "SIGNED_OUT") { approved = false; shell.hidden = true; gate.hidden = false; }
        if (session && !approved) setTimeout(function () { enterStudio(session.user).catch(function (error) { setMessage(error.message || "Could not open the editor.", true); }); }, 0);
    });
    client.auth.getSession().then(function (result) {
        if (result.error) throw result.error;
        if (result.data.session) return enterStudio(result.data.session.user);
        setMessage("Sign in with your Supabase owner account.");
    }).catch(function (error) { setMessage(error.message || "Could not connect to Supabase.", true); });
})();

(function () {
    "use strict";

    var frame = document.getElementById("site-preview");
    var previewWrap = document.getElementById("preview-wrap");
    var saveButton = document.getElementById("save-button");
    var discardButton = document.getElementById("discard-button");
    var saveState = document.getElementById("save-state");
    var details = document.getElementById("selection-details");
    var empty = document.getElementById("inspector-empty");
    var inspectorTitle = document.getElementById("inspector-title");
    var selectedText = document.getElementById("selected-text");
    var selectedSection = document.getElementById("selection-section");
    var linkField = document.getElementById("link-field");
    var linkUrl = document.getElementById("link-url");
    var imageField = document.getElementById("image-field");
    var imageUrl = document.getElementById("image-url");
    var imageAlt = document.getElementById("image-alt");
    var previewLoading = document.getElementById("preview-loading");
    var newItemButton = document.getElementById("new-item-button");
    var newItemLabel = document.getElementById("new-item-label");
    var entryManagement = document.getElementById("entry-management");
    var moveUpButton = document.getElementById("move-up-button");
    var moveDownButton = document.getElementById("move-down-button");
    var entryDialog = document.getElementById("new-entry-dialog");
    var entryForm = document.getElementById("new-entry-form");
    var dirty = false;
    var selectedElement = null;
    var selectedKind = "text";
    var selectedEntry = null;
    var currentSection = "top";
    var nextEditableId = 1000;
    var knownOrigin = window.location.origin;

    function setState(message, kind) {
        saveState.textContent = message;
        saveState.classList.toggle("is-dirty", kind === "dirty");
        saveState.classList.toggle("is-error", kind === "error");
    }

    function markDirty() {
        dirty = true;
        saveButton.disabled = false;
        discardButton.disabled = false;
        setState("Unsaved changes", "dirty");
    }

    function sectionName(id) {
        var names = { top: "Introduction", now: "Right now", work: "Selected work", side: "Side projects", toolbox: "Toolbox", cv: "Experience & CV", contact: "Contact" };
        return names[id] || "Portfolio";
    }

    function currentFrameDocument() {
        try { return frame.contentDocument; } catch (error) { return null; }
    }

    function entryNodes(kind) {
        var doc = currentFrameDocument();
        if (!doc) return [];
        return Array.prototype.slice.call(doc.querySelectorAll(kind === "work" ? "#work .work > .job" : "#side .side > article"));
    }

    function showEntryTools() {
        var nodes = selectedEntry ? entryNodes(selectedEntry.kind) : [];
        var index = selectedEntry ? nodes.indexOf(selectedEntry.node) : -1;
        selectedEntry = index >= 0 ? { kind: selectedEntry.kind, node: nodes[index] } : null;
        entryManagement.hidden = !selectedEntry;
        if (selectedEntry) {
            moveUpButton.disabled = index <= 0;
            moveDownButton.disabled = index >= nodes.length - 1;
        }
    }

    function updateNewItemButton() {
        var canAdd = currentSection === "work" || currentSection === "side";
        newItemButton.hidden = !canAdd;
        newItemLabel.textContent = currentSection === "side" ? "Add side project" : "Add project";
    }

    function updateEntryCounts() {
        var doc = currentFrameDocument();
        if (!doc) return;
        document.querySelector('[data-section="work"] small').textContent = String(doc.querySelectorAll("#work .work > .job").length).padStart(2, "0");
        document.querySelector('[data-section="side"] small').textContent = String(doc.querySelectorAll("#side .side > article").length).padStart(2, "0");
    }

    function onFrameReady() {
        previewLoading.classList.add("is-hidden");
        var doc = currentFrameDocument();
        if (!doc) {
            previewLoading.textContent = "The preview could not open. Restart the local CMS server and reload.";
            previewLoading.classList.remove("is-hidden");
            setState("Preview unavailable", "error");
            return;
        }
        doc.querySelectorAll("[data-cms-editable]").forEach(function (element) {
            element.setAttribute("contenteditable", "plaintext-only");
            element.setAttribute("spellcheck", "false");
        });
        if (doc.body) doc.body.dataset.cmsReady = "true";
    }

    function showSelection(message) {
        selectedElement = currentFrameDocument() && currentFrameDocument().activeElement;
        if (message.kind === "image") {
            var imageDoc = currentFrameDocument();
            selectedElement = imageDoc && imageDoc.querySelector('[data-cms-image-id="' + message.id + '"]');
        }
        if (!selectedElement || selectedElement === currentFrameDocument().body) return;

        selectedKind = message.kind || "text";
        selectedEntry = message.itemKind && Number.isInteger(message.itemIndex)
            ? { kind: message.itemKind, node: entryNodes(message.itemKind)[message.itemIndex] }
            : null;
        empty.hidden = true;
        details.hidden = false;
        inspectorTitle.textContent = selectedKind === "image" ? "Photo details" : selectedKind === "link" ? "Link details" : "Text selected";
        selectedText.textContent = message.text || (selectedKind === "image" ? "Image" : selectedElement.tagName.toLowerCase());
        selectedSection.textContent = sectionName(message.section);
        linkField.hidden = selectedKind !== "link";
        imageField.hidden = selectedKind !== "image";
        if (selectedKind === "link") linkUrl.value = message.href || "";
        if (selectedKind === "image") {
            imageUrl.value = message.src || "";
            imageAlt.value = message.alt || "";
        }
        showEntryTools();
    }

    window.addEventListener("message", function (event) {
        if (event.origin !== knownOrigin || event.source !== frame.contentWindow || !event.data) return;
        if (event.data.type === "cms-select") showSelection(event.data);
        if (event.data.type === "cms-change") markDirty();
    });

    frame.addEventListener("load", onFrameReady);
    if (frame.contentDocument && frame.contentDocument.readyState === "complete") onFrameReady();

    function safeLink(value) {
        var valueTrimmed = value.trim();
        return valueTrimmed === "" || /^(https?:|mailto:|tel:|\/|#|\.\/|\.\.\/)/i.test(valueTrimmed);
    }

    linkUrl.addEventListener("input", function () {
        if (!selectedElement || selectedKind !== "link") return;
        if (!safeLink(linkUrl.value)) {
            linkUrl.setCustomValidity("Use a web, email, phone, or relative link.");
            linkUrl.reportValidity();
            return;
        }
        linkUrl.setCustomValidity("");
        selectedElement.setAttribute("href", linkUrl.value.trim());
        markDirty();
    });

    imageUrl.addEventListener("input", function () {
        if (!selectedElement || selectedKind !== "image") return;
        selectedElement.setAttribute("src", imageUrl.value.trim());
        markDirty();
    });
    imageAlt.addEventListener("input", function () {
        if (!selectedElement || selectedKind !== "image") return;
        selectedElement.setAttribute("alt", imageAlt.value);
        markDirty();
    });

    function cleanAndReadPage() {
        var doc = currentFrameDocument();
        if (!doc) throw new Error("The preview is unavailable. Reload it before saving.");
        doc.querySelectorAll("[data-cms-editable]").forEach(function (element) {
            element.removeAttribute("contenteditable");
            element.removeAttribute("spellcheck");
            element.removeAttribute("data-cms-editable");
            element.classList.remove("cms-selected");
        });
        doc.querySelectorAll(".cms-selected").forEach(function (element) { element.classList.remove("cms-selected"); });
        doc.querySelectorAll("[data-cms-image-id]").forEach(function (element) { element.removeAttribute("data-cms-image-id"); });
        doc.documentElement.classList.remove("cms-edit-mode");
        doc.querySelectorAll("[data-cms-editor-style]").forEach(function (element) { element.remove(); });
        doc.querySelectorAll("[data-cms-preview]").forEach(function (element) { element.remove(); });
        doc.body.removeAttribute("data-cms-ready");
        var page = doc.querySelector(".page");
        if (!page) throw new Error("The portfolio preview is missing its page content.");
        return { html: "<!DOCTYPE html>\n" + doc.documentElement.outerHTML, pageHtml: page.innerHTML };
    }

    function reloadFrame() {
        previewLoading.classList.remove("is-hidden");
        frame.src = "/?cms=1&refresh=" + Date.now();
    }

    function svgArt(doc, className) {
        var ns = "http://www.w3.org/2000/svg";
        var svg = doc.createElementNS(ns, "svg");
        svg.setAttribute("class", className);
        svg.setAttribute("viewBox", "0 0 220 112");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        var background = doc.createElementNS(ns, "rect");
        background.setAttribute("width", "220"); background.setAttribute("height", "112"); background.setAttribute("rx", "4");
        background.setAttribute("fill", className === "project-art" ? "#e8e3d2" : "#e5e0eb"); background.setAttribute("stroke", "none");
        var circle = doc.createElementNS(ns, "circle");
        circle.setAttribute("cx", "110"); circle.setAttribute("cy", "56"); circle.setAttribute("r", "27");
        circle.setAttribute("fill", "none"); circle.setAttribute("stroke", "#b8361e"); circle.setAttribute("stroke-width", "2");
        var path = doc.createElementNS(ns, "path");
        path.setAttribute("d", "M42 83h136M69 70l25-27 18 17 37-33"); path.setAttribute("fill", "none");
        path.setAttribute("stroke", "#24427a"); path.setAttribute("stroke-width", "3"); path.setAttribute("stroke-linecap", "round"); path.setAttribute("stroke-linejoin", "round");
        svg.append(background, circle, path);
        return svg;
    }

    function markNewFields(root, kind) {
        var selectors = kind === "work"
            ? ".yr, .meta-kind, .status, h3, .what, p, .stack, .links a"
            : "h4, .t, p, h4 a";
        root.querySelectorAll(selectors).forEach(function (element) {
            element.setAttribute("data-cms-editable", "new-" + nextEditableId++);
            element.setAttribute("contenteditable", "plaintext-only");
            element.setAttribute("spellcheck", "false");
        });
    }

    function appendProject(values, kind) {
        var doc = currentFrameDocument();
        var isSide = kind === "side";
        var root = doc.createElement(isSide ? "article" : "li");
        if (isSide) {
            root.innerHTML = '<svg class="side-art" viewBox="0 0 220 112" aria-hidden="true" focusable="false"><rect width="220" height="112" rx="4" fill="#e5e0eb" stroke="none"/><circle cx="110" cy="56" r="27" fill="none" stroke="#b8361e" stroke-width="2"/><path d="M42 83h136M69 70l25-27 18 17 37-33" fill="none" stroke="#24427a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><h4></h4><div class="t"></div><p></p>';
            var sideTitle = root.querySelector("h4");
            sideTitle.append(doc.createTextNode(values.title + " "));
            var sideLink = doc.createElement("a");
            sideLink.className = "u"; sideLink.href = values.link || "#"; sideLink.textContent = "repo ↗";
            sideLink.target = "_blank"; sideLink.rel = "noopener"; sideTitle.append(sideLink);
            root.querySelector(".t").textContent = values.stack || "Tools and stack";
            root.querySelector("p").textContent = values.description || "Add a description in the preview.";
            doc.querySelector("#side .side").append(root);
        } else {
            root.className = "job fade in";
            root.innerHTML = '<div class="meta"></div><div><h3></h3><div class="what"></div><p></p><div class="stack"></div><div class="links"><a class="u" target="_blank" rel="noopener"></a></div></div>';
            var meta = root.querySelector(".meta");
            meta.append(svgArt(doc, "project-art"));
            var year = doc.createElement("div"); year.className = "yr"; year.textContent = values.year || "2026";
            var category = doc.createElement("span"); category.className = "meta-kind"; category.textContent = values.kind || "Personal project";
            var status = doc.createElement("span"); status.className = "status wip"; status.textContent = "Work in progress";
            meta.append(year, category, doc.createElement("br"), status);
            root.querySelector("h3").textContent = values.title;
            root.querySelector(".what").textContent = values.summary || "Add a short introduction in the preview.";
            root.querySelector("p").textContent = values.description || "Add a project description in the preview.";
            root.querySelector(".stack").textContent = values.stack || "Add tools and technologies in the preview.";
            var link = root.querySelector(".links a"); link.href = values.link || "#"; link.textContent = "Project link ↗";
            doc.querySelector("#work .work").append(root);
        }
        markNewFields(root, kind);
        root.scrollIntoView({ behavior: "smooth", block: "center" });
        var heading = root.querySelector(isSide ? "h4" : "h3");
        if (heading) heading.focus();
        markDirty();
        updateEntryCounts();
    }

    function openEntryDialog() {
        var isSide = currentSection === "side";
        document.getElementById("dialog-title").textContent = isSide ? "Add a side project" : "Add to your work";
        document.getElementById("entry-year-wrap").hidden = isSide;
        document.getElementById("entry-kind-wrap").hidden = isSide;
        document.getElementById("entry-summary-wrap").hidden = isSide;
        entryForm.reset();
        entryDialog.showModal();
        document.getElementById("entry-title").focus();
    }

    newItemButton.addEventListener("click", openEntryDialog);
    document.getElementById("close-dialog-button").addEventListener("click", function () { entryDialog.close(); });
    document.getElementById("cancel-dialog-button").addEventListener("click", function () { entryDialog.close(); });
    entryForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var link = document.getElementById("entry-link").value.trim();
        if (link && !safeLink(link)) { document.getElementById("entry-link").setCustomValidity("Use a web, email, or phone link."); document.getElementById("entry-link").reportValidity(); return; }
        document.getElementById("entry-link").setCustomValidity("");
        var values = {
            title: document.getElementById("entry-title").value.trim(),
            year: document.getElementById("entry-year").value.trim(),
            kind: document.getElementById("entry-kind").value.trim(),
            summary: document.getElementById("entry-summary").value.trim(),
            description: document.getElementById("entry-description").value.trim(),
            stack: document.getElementById("entry-stack").value.trim(),
            link: link
        };
        appendProject(values, currentSection === "side" ? "side" : "work");
        entryDialog.close();
        var doc = currentFrameDocument();
        var nodes = entryNodes(currentSection === "side" ? "side" : "work");
        var created = nodes[nodes.length - 1];
        selectedEntry = { kind: currentSection === "side" ? "side" : "work", node: created };
        showEntryTools();
        var entryTitle = created.querySelector(currentSection === "side" ? "h4" : "h3");
        if (entryTitle) entryTitle.focus();
    });

    function moveSelectedEntry(direction) {
        if (!selectedEntry) return;
        var nodes = entryNodes(selectedEntry.kind);
        var index = nodes.indexOf(selectedEntry.node);
        var neighbor = nodes[index + direction];
        if (!neighbor) return;
        var list = selectedEntry.node.parentNode;
        if (direction < 0) list.insertBefore(selectedEntry.node, neighbor);
        else list.insertBefore(neighbor, selectedEntry.node);
        selectedEntry.node.scrollIntoView({ behavior: "smooth", block: "center" });
        showEntryTools();
        markDirty();
    }

    moveUpButton.addEventListener("click", function () { moveSelectedEntry(-1); });
    moveDownButton.addEventListener("click", function () { moveSelectedEntry(1); });
    document.getElementById("delete-item-button").addEventListener("click", function () {
        if (!selectedEntry || !window.confirm("Remove this project from the portfolio? You can discard the change before saving.")) return;
        selectedEntry.node.remove();
        selectedEntry = null;
        entryManagement.hidden = true;
        details.hidden = true;
        empty.hidden = false;
        updateEntryCounts();
        markDirty();
    });

    saveButton.addEventListener("click", async function () {
        saveButton.disabled = true;
        discardButton.disabled = true;
        setState("Publishing through Supabase…");
        try {
            var payload = cleanAndReadPage();
            var config = window.PORTFOLIO_SUPABASE;
            var supabaseClient = window.supabase.createClient(config.url, config.publishableKey);
            var sessionResult = await supabaseClient.auth.getSession();
            if (sessionResult.error || !sessionResult.data.session) throw new Error("Your Supabase session ended. Sign in again to save.");
            var user = sessionResult.data.session.user;
            var saved = await supabaseClient.from("portfolio_content").upsert({ id: "home", page_html: payload.pageHtml, is_published: true, updated_at: new Date().toISOString(), updated_by: user.id }, { onConflict: "id" });
            if (saved.error) throw saved.error;
            var localSave = false;
            if (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") {
                try {
                    var response = await fetch("/api/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: payload.html }) });
                    localSave = response.ok;
                } catch (error) { localSave = false; }
            }
            dirty = false;
            setState("Published from Supabase");
            document.getElementById("last-saved").textContent = localSave ? "Published · local index.html synced" : "Published · Supabase database";
            var pageContent = payload.pageHtml;
            details.hidden = true;
            empty.hidden = false;
            selectedElement = null;
            if (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") reloadFrame();
            else {
                var parser = new DOMParser();
                var freshDoc = parser.parseFromString(await (await fetch("/index.html", { cache: "no-store" })).text(), "text/html");
                var previewMarker = freshDoc.createElement("script"); previewMarker.textContent = "window.__CMS_PREVIEW__=true;"; previewMarker.setAttribute("data-cms-preview", "true"); freshDoc.head.appendChild(previewMarker);
                var base = freshDoc.createElement("base"); base.href = window.location.origin + "/"; base.setAttribute("data-cms-preview", "true"); freshDoc.head.prepend(base);
                freshDoc.querySelector(".page").innerHTML = pageContent;
                frame.srcdoc = "<!doctype html>" + freshDoc.documentElement.outerHTML;
            }
        } catch (error) {
            setState(error.message || "Save failed", "error");
            saveButton.disabled = false;
            discardButton.disabled = false;
        }
    });

    discardButton.addEventListener("click", function () {
        if (dirty && !window.confirm("Discard your unsaved changes and reload the last saved site?")) return;
        dirty = false;
        saveButton.disabled = true;
        discardButton.disabled = true;
        selectedElement = null;
        details.hidden = true;
        empty.hidden = false;
        setState("All changes saved");
        document.getElementById("last-saved").textContent = "Reloaded from your site";
        reloadFrame();
    });

    document.getElementById("section-nav").addEventListener("click", function (event) {
        var button = event.target.closest("[data-section]");
        if (!button) return;
        currentSection = button.dataset.section;
        updateNewItemButton();
        document.querySelectorAll(".nav-item").forEach(function (item) { item.classList.toggle("active", item === button); });
        var doc = currentFrameDocument();
        if (!doc) return;
        var sectionId = button.dataset.section;
        var target = sectionId === "top" ? doc.querySelector(".mast") : doc.getElementById(sectionId);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    document.querySelectorAll("[data-view]").forEach(function (button) {
        button.addEventListener("click", function () {
            var mobile = button.dataset.view === "mobile";
            previewWrap.classList.toggle("is-mobile", mobile);
            document.querySelectorAll("[data-view]").forEach(function (item) { item.classList.toggle("active", item === button); });
            document.getElementById("preview-size-label").textContent = mobile ? "Mobile · 390px" : "Desktop · 100%";
        });
    });

    updateNewItemButton();

    window.addEventListener("keydown", function (event) {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
            event.preventDefault();
            if (!saveButton.disabled) saveButton.click();
        }
    });

    if (window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") return;
    fetch("/api/status").then(function (response) {
        if (!response.ok) throw new Error("Local save service unavailable");
        return response.json();
    }).then(function (data) {
        document.getElementById("last-saved").textContent = data.lastSaved ? "Local fallback file ready" : "Ready when you are";
    }).catch(function () {
        setState("Local save service unavailable", "error");
        previewLoading.textContent = "Start the CMS with npm run cms, then reload this page.";
        previewLoading.classList.remove("is-hidden");
    });
})();

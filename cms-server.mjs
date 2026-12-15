import { createServer } from "node:http";
import { readFile, rename, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const pagePath = join(root, "index.html");
const port = Number.parseInt(process.env.CMS_PORT || "4174", 10);
const maxBodyBytes = 2 * 1024 * 1024;
const mimeTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".js": "text/javascript; charset=utf-8",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".svg": "image/svg+xml"
};

function send(response, status, body, type = "text/plain; charset=utf-8") {
    response.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "frame-ancestors 'self'"
    });
    response.end(body);
}

function sendJson(response, status, data) {
    send(response, status, JSON.stringify(data), "application/json; charset=utf-8");
}

async function readRequestBody(request) {
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
        size += chunk.length;
        if (size > maxBodyBytes) throw new Error("The page is larger than the local editor can save.");
        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString("utf8");
}

function isAllowedHost(host) {
    return host === `127.0.0.1:${port}` || host === `localhost:${port}`;
}

function safeStaticPath(pathname) {
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { return null; }
    if (decoded.includes("\\") || decoded.includes("\0")) return null;
    if (decoded === "/") decoded = "/index.html";
    if (decoded === "/admin" || decoded === "/admin/") decoded = "/admin.html";
    const allowedRootFiles = new Set(["/index.html", "/admin.html", "/admin.css", "/admin.js", "/supabase-config.js", "/profile_pic.jpg", "/pro_summary.png", "/pro_summary_1.png"]);
    const isAsset = decoded.startsWith("/assets/") && !decoded.split("/").some((part) => part === ".." || part.startsWith("."));
    if (!allowedRootFiles.has(decoded) && !isAsset) return null;
    const filePath = resolve(root, `.${decoded}`);
    if (!filePath.startsWith(root + sep)) return null;
    return filePath;
}

const server = createServer(async (request, response) => {
    if (!isAllowedHost(request.headers.host || "")) {
        send(response, 403, "This editor only accepts requests from this computer.");
        return;
    }

    let url;
    try { url = new URL(request.url || "/", `http://${request.headers.host}`); }
    catch { send(response, 400, "Invalid URL."); return; }

    if (url.pathname === "/api/status" && request.method === "GET") {
        try {
            const file = await stat(pagePath);
            sendJson(response, 200, { lastSaved: file.mtime.toISOString(), file: "index.html" });
        } catch {
            sendJson(response, 500, { error: "Could not read index.html." });
        }
        return;
    }

    if (url.pathname === "/api/save" && request.method === "POST") {
        const expectedOrigin = `http://${request.headers.host}`;
        if (request.headers.origin !== expectedOrigin) {
            sendJson(response, 403, { error: "Save requests must come from this local editor." });
            return;
        }
        try {
            const raw = await readRequestBody(request);
            const payload = JSON.parse(raw);
            const html = typeof payload.html === "string" ? payload.html : "";
            if (!/^\s*<!doctype html>/i.test(html) || !/<html[\s>]/i.test(html) || !/<\/html>\s*$/i.test(html)) {
                sendJson(response, 400, { error: "The preview does not contain a complete HTML page." });
                return;
            }
            const tempPath = join(root, `.index.${process.pid}.tmp`);
            await writeFile(tempPath, html, { encoding: "utf8", mode: 0o644 });
            await rename(tempPath, pagePath);
            sendJson(response, 200, { saved: true, file: "index.html", savedAt: new Date().toISOString() });
        } catch (error) {
            const tooLarge = error.message && error.message.includes("larger than");
            sendJson(response, tooLarge ? 413 : 400, { error: error.message || "Could not save the page." });
        }
        return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
        send(response, 405, "Method not allowed.");
        return;
    }

    const filePath = safeStaticPath(url.pathname);
    if (!filePath) {
        send(response, 404, "Not found.");
        return;
    }
    try {
        const body = await readFile(filePath);
        const type = mimeTypes[extname(filePath).toLowerCase()] || "application/octet-stream";
        response.writeHead(200, {
            "Content-Type": type,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer"
        });
        response.end(request.method === "HEAD" ? undefined : body);
    } catch {
        send(response, 404, "Not found.");
    }
});

server.listen(port, "127.0.0.1", () => {
    console.log(`Batcave Studio is ready at http://127.0.0.1:${port}/admin`);
    console.log("Local editor. Saves publish through Supabase and sync index.html on this computer.");
});

server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`Port ${port} is already in use. Set CMS_PORT to choose another port.`);
    } else {
        console.error(error.message);
    }
    process.exitCode = 1;
});

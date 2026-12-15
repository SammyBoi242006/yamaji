import page from "./privacy_policy.html";

export default {
  fetch(request) {
    const path = new URL(request.url).pathname;
    if (!["/", "/index.html", "/privacy_policy", "/privacy_policy/", "/privacy_policy.html"].includes(path)) {
      return new Response("Not found", { status: 404 });
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    return new Response(request.method === "HEAD" ? null : page, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=300",
      },
    });
  },
};

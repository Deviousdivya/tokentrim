/* TokenTrim embeddable widget. Usage: <script src="https://YOUR-SITE/embed.js" async></script>
   Optional: add data-target="#some-element-id" to choose where it renders (default: right after the script tag). */
(function () {
  var s = document.currentScript;
  if (!s) return;
  var origin = new URL(s.src).origin;
  var f = document.createElement("iframe");
  f.src = origin + "/embed";
  f.title = "TokenTrim LLM cost quick check";
  f.loading = "lazy";
  f.style.cssText = "width:100%;max-width:720px;height:520px;border:1px solid #2a3556;border-radius:14px;";
  var t = s.getAttribute("data-target");
  var host = t && document.querySelector(t);
  if (host) host.appendChild(f); else s.parentNode.insertBefore(f, s.nextSibling);
})();

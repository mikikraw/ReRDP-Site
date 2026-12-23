/* Update download links and install commands from the latest GitHub release. */
(async function () {
  const repo = "mikikraw/ReRDP";
  const request = async (url) => {
    const response = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Date.now(), {
      cache: "no-store", signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    return response.json();
  };
  try {
    const release = await request(`https://api.github.com/repos/${repo}/releases/latest`);
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const asset = assets.find(a => /^ReRDP-.*\.(tar\.gz|tar\.xz|tgz)$/i.test(a.name || "")) || assets[0];
    if (!asset || !asset.browser_download_url) return;
    const name = String(asset.name || "");
    const match = name.match(/-(\d+\.\d+(?:\.\d+)?)[^/]*\.(?:tar\.gz|tar\.xz|tgz)$/i);
    const version = match ? match[1] : String(release.tag_name || "").replace(/^v/i, "");
    const folder = name.replace(/\.(tar\.gz|tar\.xz|tgz)$/i, "");
    for (const el of document.querySelectorAll("[data-release-download]")) {
      el.href = asset.browser_download_url;
    }
    for (const el of document.querySelectorAll("[data-release-version]")) {
      if (version) el.textContent = version;
    }
    for (const el of document.querySelectorAll("[data-release-archive]")) {
      el.textContent = name;
    }
    for (const el of document.querySelectorAll("[data-release-folder]")) {
      el.textContent = folder;
    }
  } catch {
    /* Keep the fallback text and link in the HTML. */
  }
})();

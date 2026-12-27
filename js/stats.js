/* Public project numbers only; no tokens, analytics or invented fallback counts. */
(async function () {
  const base = "https://api.github.com/repos/mikikraw/ReRDP";
  const logsStats = "https://rerdp-logs.krawiecmiki.workers.dev/public-stats";
  const set = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  const request = async (url) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    return response.json();
  };
  const update = async () => {
  let cached = false;
  // Keep the existing cached counter service to avoid GitHub's per-visitor limits.
  try {
    const data = await request("https://rerdprerdp-stats.krawiecmiki.workers.dev/stats");
    if (!["downloads", "stars", "forks"].every(key => Number.isFinite(data[key]) && data[key] >= 0)
        || typeof data.version !== "string") throw new Error("Invalid statistics");
    for (const key of ["downloads", "stars", "forks", "version"]) {
      set(key, typeof data[key] === "number" ? data[key].toLocaleString() : data[key]);
    }
    cached = true;
  } catch {
    // The public repository API is a fallback if the cached service is down.
  }
  if (!cached) {
    await Promise.allSettled([
      (async () => {
        try {
          const repo = await request(base);
          set("stars", repo.stargazers_count.toLocaleString());
          set("forks", repo.forks_count.toLocaleString());
        } catch {
          set("stars", "Unavailable");
          set("forks", "Unavailable");
        }
      })(),
      (async () => {
        try {
          let total = 0, latest = null;
          // Include older releases rather than silently truncating at 100.
          for (let page = 1; ; page++) {
            const releases = await request(`${base}/releases?per_page=100&page=${page}`);
            for (const release of releases) {
              if (release.draft) continue;
              if (!latest) latest = release.tag_name;
              for (const asset of release.assets || []) total += asset.download_count;
            }
            if (releases.length < 100) break;
          }
          set("downloads", total.toLocaleString());
          set("version", latest || "No releases");
        } catch {
          set("downloads", "Unavailable");
          set("version", "Unavailable");
        }
      })()
    ]);
  }
  try {
    const active = await request(logsStats);
    if (!Number.isFinite(active.active_last_hour) || active.active_last_hour < 0) {
      throw new Error("Invalid active user count");
    }
    set("active", active.active_last_hour.toLocaleString());
  } catch {
    set("active", "Unavailable");
  }
  };
  await update();
  if (typeof setInterval === "function") {
    setInterval(() => { if (!document.hidden) update(); }, 60000);
  }
})();

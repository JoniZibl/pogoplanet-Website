/* ==========================================================================
   POGO PLANET – read-only access to the game's public leaderboards
   (Firebase Realtime Database REST, no SDK, no cookies, no sign-in).
   ========================================================================== */
(function () {
  "use strict";
  const DB = "https://pogoplanet-e83a7-default-rtdb.europe-west1.firebasedatabase.app";

  const WORLDS = [
    { id: 1, key: "Easy", color: "#5f8f62", levels: [
      ["LevelEasy_0a", "First Hop"], ["LevelEasy_0b", "Warm Up"], ["LevelEasy_1", "The Jump"], ["LevelEasy_1a", "Mind the Gap"],
      ["LevelEasy_1b", "Leap of Faith"], ["LevelEasy_2", "Skaboo!?"], ["LevelEasy_2a", "Skaboo Hill"], ["LevelEasy_2b", "Skaboo Hop"],
      ["LevelEasy_3", "Sticky Skaboo!"], ["LevelEasy_3a", "Stuck Again"], ["LevelEasy_3b", "Sticky Steps"], ["LevelEasy_4", "JumpBoost!"],
      ["LevelEasy_4a", "Super Spring"], ["LevelEasy_4b", "Sky High"], ["LevelEasy_5", "Grow Skaboo!"], ["LevelEasy_5a", "Size Matters"],
      ["LevelEasy_5b", "Tight Squeeze"], ["LevelEasy_6", "Angry Skaboo!"], ["LevelEasy_6a", "Run, Pogo!"], ["LevelEasy_6b", "Red Alert"],
      ["LevelEasy_7", "Falling Block"], ["LevelEasy_7a", "Don't Stop"], ["LevelEasy_7b", "Crumble Road"], ["LevelEasy_8", "FlightBoost?!"],
      ["LevelEasy_8a", "Up in the Air"], ["LevelEasy_8b", "Cloud Nine"], ["LevelEasy_9", "Falling Skaboo!"], ["LevelEasy_9a", "Look Above!"],
      ["LevelEasy_9b", "Almost There"], ["LevelEasy_10", "Big Sucker Skaboo!"]] },
    { id: 2, key: "Normal", color: "#2f7d86", levels: [
      ["LevelNormal_1", "Into the Dark"], ["LevelNormal_2", "Turbo Skaboo!"], ["LevelNormal_3", "Lantern Lane"], ["LevelNormal_4", "Mushroom Mile"],
      ["LevelNormal_5", "Hidden Eyes"], ["LevelNormal_6", "Night Hop"], ["LevelNormal_7", "Boom Skaboo!"], ["LevelNormal_8", "Haunted Roots"],
      ["LevelNormal_9", "Shadow Leap"], ["LevelNormal_10", "Out of the Woods"]] },
    { id: 3, key: "Hard", color: "#8f4b8f", levels: [
      ["LevelHard_1", "No Mercy"], ["LevelHard_2", "Sharp Turns"], ["LevelHard_3", "Pressure Point"], ["LevelHard_4", "Razor Ridge"],
      ["LevelHard_5", "Last Breath"], ["LevelHard_6", "Iron Nerves"], ["LevelHard_7", "Danger Zone"], ["LevelHard_8", "Broken Bones"],
      ["LevelHard_9", "Pogo Pain"], ["LevelHard_10", "No Way Back"]] },
    { id: 4, key: "Insane", color: "#c4472d", levels: [
      ["LevelInsane_1", "Pure Madness"], ["LevelInsane_2", "Bad Idea"], ["LevelInsane_3", "Nightmare Fuel"]] },
  ];
  const LEVELS = [];
  WORLDS.forEach((w) => w.levels.forEach(([scene, name], i) => LEVELS.push({ scene, name, world: w.id, worldKey: w.key, color: w.color, n: i + 1 })));
  const byScene = Object.fromEntries(LEVELS.map((l) => [l.scene, l]));

  async function get(path, query) {
    const url = DB + "/" + path + ".json" + (query ? "?" + query : "");
    const r = await fetch(url, { cache: "no-store", credentials: "omit" });
    let body = null;
    try { body = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok || (body && body.error)) {
      const err = new Error((body && body.error) || ("HTTP " + r.status));
      err.status = r.status;
      throw err;
    }
    return body;
  }
  const q = (o) => Object.entries(o).map(([k, v]) => k + "=" + encodeURIComponent(JSON.stringify(v))).join("&");

  const levelCache = new Map();
  /** Full sorted leaderboard of a level: [{uid, name, time, hat, ts}] fastest first. */
  function level(scene) {
    if (levelCache.has(scene)) return levelCache.get(scene);
    const p = get("scores/" + scene).then((data) => {
      const rows = [];
      for (const uid in data || {}) {
        const e = data[uid];
        if (!e || typeof e.time !== "number" || !(e.time > 0)) continue;
        rows.push({ uid, name: e.userId || "Pogo", time: e.time, hat: typeof e.hat === "number" ? e.hat : -1, ts: e.timestamp || "" });
      }
      rows.sort((a, b) => a.time - b.time);
      rows.forEach((r, i) => { r.rank = i + 1; });
      return rows;
    });
    levelCache.set(scene, p);
    p.catch(() => levelCache.delete(scene));
    return p;
  }

  const endlessCache = new Map();
  function endless(diff) {
    if (endlessCache.has(diff)) return endlessCache.get(diff);
    const p = get("endless_scores/" + diff + "/Endless_" + diff).then((data) => {
      const rows = [];
      for (const uid in data || {}) {
        const e = data[uid];
        if (!e || typeof e.meters !== "number") continue;
        rows.push({ uid, name: e.userId || "Pogo", meters: e.meters, hat: typeof e.hat === "number" ? e.hat : -1, ts: e.timestamp || "" });
      }
      rows.sort((a, b) => b.meters - a.meters);
      rows.forEach((r, i) => { r.rank = i + 1; });
      return rows;
    });
    endlessCache.set(diff, p);
    p.catch(() => endlessCache.delete(diff));
    return p;
  }

  /** Combo records (only once the database rule makes them public). */
  async function combos() {
    try {
      const data = await get("comboRecords", q({ orderBy: "combo", limitToLast: 100 }));
      const rows = Object.values(data || {}).filter((e) => e && typeof e.combo === "number")
        .map((e) => ({ uid: e.uid, name: e.name || "Pogo", combo: e.combo, ts: e.updatedAt }));
      rows.sort((a, b) => b.combo - a.combo);
      rows.forEach((r, i) => { r.rank = i + 1; });
      return rows;
    } catch (e) { return null; }
  }

  /** Public profile snapshot (only once the database rule makes it public). */
  async function profile(uid) {
    try { return await get("publicUsers/" + encodeURIComponent(uid) + "/profile"); } catch (e) { return null; }
  }

  /**
   * Find players by name across all levels.
   * Uses the userId index when the database has it, otherwise reads the
   * level lists one by one (slower, but works without any rule change).
   * onProgress(done, total) is called while searching.
   */
  async function search(name, onProgress) {
    name = String(name || "").trim();
    if (name.length < 2) return [];
    const players = new Map();
    const add = (scene, r) => {
      let p = players.get(r.uid);
      if (!p) { p = { uid: r.uid, name: r.name, hat: r.hat, runs: [] }; players.set(r.uid, p); }
      if (r.hat >= 0) p.hat = r.hat;
      p.runs.push({ scene, time: r.time, rank: r.rank || null });
    };
    let indexed = true;
    try {
      await get("scores/" + LEVELS[0].scene, q({ orderBy: "userId", equalTo: name, limitToFirst: 1 }));
    } catch (e) { indexed = false; }

    const lower = name.toLowerCase();
    const total = LEVELS.length;
    let done = 0;
    const queue = LEVELS.slice();
    async function worker() {
      while (queue.length) {
        const L = queue.shift();
        try {
          if (indexed) {
            const data = await get("scores/" + L.scene, q({ orderBy: "userId", startAt: name, endAt: name + "", limitToFirst: 20 }));
            for (const uid in data || {}) {
              const e = data[uid];
              if (e && e.time > 0) add(L.scene, { uid, name: e.userId, time: e.time, hat: typeof e.hat === "number" ? e.hat : -1 });
            }
          } else {
            const rows = await level(L.scene);
            rows.forEach((r) => { if (r.name.toLowerCase().includes(lower)) add(L.scene, r); });
          }
        } catch (e) { /* skip level */ }
        done++;
        if (onProgress) onProgress(done, total);
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    const list = [...players.values()];
    // exact (case-insensitive) matches first, then most levels played
    list.sort((a, b) => (b.name.toLowerCase() === lower) - (a.name.toLowerCase() === lower) || b.runs.length - a.runs.length);
    return list;
  }

  /**
   * Everything we know about one player. Times arrive fast (one tiny request
   * per level); ranks need the full level list and are filled in afterwards
   * through onRank(run) so the profile can render right away.
   */
  async function player(uid, onProgress, onRank) {
    const runs = [];
    let name = null, hat = -1, done = 0;
    const queue = LEVELS.slice();
    async function worker() {
      while (queue.length) {
        const L = queue.shift();
        try {
          const data = await get("scores/" + L.scene, q({ orderBy: "$key", equalTo: uid }));
          const e = data && data[uid];
          if (e && e.time > 0) {
            runs.push({ scene: L.scene, time: e.time, rank: null, of: null, ts: e.timestamp || "" });
            name = name || e.userId;
            if (typeof e.hat === "number") hat = e.hat;
          }
        } catch (err) { /* skip */ }
        done++;
        if (onProgress) onProgress(done, LEVELS.length);
      }
    }
    const prof = profile(uid);
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    runs.sort((a, b) => LEVELS.indexOf(byScene[a.scene]) - LEVELS.indexOf(byScene[b.scene]));
    const result = { uid, name, hat, runs, profile: await prof };
    if (onRank) {
      const rq = runs.slice();
      const rankWorker = async () => {
        while (rq.length) {
          const run = rq.shift();
          try {
            const rows = await level(run.scene);
            const r = rows.find((x) => x.uid === uid);
            run.rank = r ? r.rank : null;
            run.of = rows.length;
            onRank(run);
          } catch (err) { /* skip */ }
        }
      };
      Promise.all([rankWorker(), rankWorker(), rankWorker()]);
    }
    return result;
  }

  window.LB = { WORLDS, LEVELS, byScene, level, endless, combos, profile, search, player };
})();

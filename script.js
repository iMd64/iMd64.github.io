// NEXUS — Orbital telemetry, theme persistence & keyboard navigation
(function () {
  const root = document.documentElement;
  const toggleBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  const utcClock = document.getElementById("utc-clock");
  const plotterStage = document.getElementById("plotter-stage");
  const plotterCoords = document.getElementById("plotter-coords");
  const plotterReadout = document.getElementById("plotter-readout");

  const sectors = Array.from(document.querySelectorAll(".sector"));
  const orbitNodes = Array.from(document.querySelectorAll(".orbit-node"));
  const orbitRings = Array.from(document.querySelectorAll(".orbit-ring"));

  const DEFAULT_READOUT = "STANDBY // SELECT SECTOR [1–5]";

  /* ------------------------------------------------------------------
     1. Theme Persistence (Night Deck / Daylight Manual)
     ------------------------------------------------------------------ */
  const saved = localStorage.getItem("nexus-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = saved || (prefersDark ? "dark" : "light");

  function applyTheme(theme) {
    if (theme === "light") {
      root.setAttribute("data-theme", "light");
      if (themeLabel) themeLabel.textContent = "DAY MANUAL";
    } else {
      root.removeAttribute("data-theme");
      if (themeLabel) themeLabel.textContent = "NIGHT DECK";
    }
    localStorage.setItem("nexus-theme", theme);
  }

  applyTheme(initialTheme);

  function toggleTheme() {
    const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  }

  toggleBtn?.addEventListener("click", toggleTheme);

  /* ------------------------------------------------------------------
     2. Live UTC Flight Clock
     ------------------------------------------------------------------ */
  function updateClock() {
    if (!utcClock) return;
    const now = new Date();
    const hh = String(now.getUTCHours()).padStart(2, "0");
    const mm = String(now.getUTCMinutes()).padStart(2, "0");
    const ss = String(now.getUTCSeconds()).padStart(2, "0");
    utcClock.textContent = `UTC ${hh}:${mm}:${ss}`;
  }

  updateClock();
  setInterval(updateClock, 1000);

  /* ------------------------------------------------------------------
     3. Bidirectional Sync: Course Sectors <-> Orbital Ephemeris SVG
     ------------------------------------------------------------------ */
  function setActiveSector(code) {
    orbitNodes.forEach((node) => {
      node.classList.toggle("is-active", node.dataset.target === code);
    });
    orbitRings.forEach((ring) => {
      ring.classList.toggle("is-active", ring.dataset.orbit === code);
    });
    sectors.forEach((sector) => {
      sector.classList.toggle("is-locked", sector.dataset.code === code);
    });

    if (!plotterReadout) return;
    if (!code) {
      plotterReadout.textContent = DEFAULT_READOUT;
      return;
    }

    const match = sectors.find((s) => s.dataset.code === code);
    if (match) {
      plotterReadout.textContent = `${code} >> ${match.dataset.url}`;
    }
  }

  sectors.forEach((sector) => {
    const code = sector.dataset.code;
    sector.addEventListener("mouseenter", () => setActiveSector(code));
    sector.addEventListener("focus", () => setActiveSector(code));
    sector.addEventListener("mouseleave", () => setActiveSector(null));
    sector.addEventListener("blur", () => setActiveSector(null));
  });

  function jumpToSector(code) {
    const target = document.getElementById(`sector-${code}`);
    if (!target) return;
    setActiveSector(code);
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
  }

  orbitNodes.forEach((node) => {
    const code = node.dataset.target;
    node.addEventListener("mouseenter", () => setActiveSector(code));
    node.addEventListener("mouseleave", () => setActiveSector(null));
    node.addEventListener("click", () => jumpToSector(code));
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        jumpToSector(code);
      }
    });
  });

  /* ------------------------------------------------------------------
     4. Live Azimuth / Elevation Pointer Telemetry on Orbital Stage
     ------------------------------------------------------------------ */
  plotterStage?.addEventListener("mousemove", (event) => {
    if (!plotterCoords) return;
    const rect = plotterStage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = event.clientX - cx;
    const dy = cy - event.clientY;

    const az = Math.round(((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360);
    const dist = Math.min(1, Math.hypot(dx, dy) / (rect.width / 2));
    const el = Math.round((1 - dist) * 90);

    const azStr = String(az).padStart(3, "0");
    const elStr = String(el).padStart(2, "0");
    plotterCoords.textContent = `AZ ${azStr}° · EL +${elStr}°`;
  });

  plotterStage?.addEventListener("mouseleave", () => {
    if (plotterCoords) plotterCoords.textContent = "AZ 000° · EL +00°";
  });

  /* ------------------------------------------------------------------
     5. Keyboard Shortcuts: [1–5] Lock Sector, [T] Toggle Theme
     ------------------------------------------------------------------ */
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (event.key.toLowerCase() === "t") {
      toggleTheme();
      return;
    }

    if (/^[1-5]$/.test(event.key)) {
      const target = sectors.find((s) => s.dataset.key === event.key);
      if (target) {
        event.preventDefault();
        jumpToSector(target.dataset.code);
      }
    }
  });
})();
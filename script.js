(() => {
  "use strict";

  const SITE = window.MM_SITE || {};
  const isIndex = SITE.page === "index";

  /* ===============================
     UTIL
  =============================== */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ===============================
     MOBILE NAV
  =============================== */
  const burger = document.querySelector(".nav__burger");
  const mobile = document.querySelector(".nav__mobile");
  if (burger && mobile) {
    burger.addEventListener("click", () => {
      const open = mobile.style.display === "block";
      mobile.style.display = open ? "none" : "block";
      burger.setAttribute("aria-expanded", String(!open));
    });
  }

  /* ===============================
     SCROLL REVEAL
  =============================== */
  const revealEls = [...document.querySelectorAll(".reveal")];
  if ("IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ===============================
     HERO TILT
  =============================== */
  const tiltCard = document.querySelector("[data-tilt-card]");
  if (tiltCard) {
    let tx = 0, ty = 0, rx = 0, ry = 0;
    let mx = 0, my = 0;

    const onMove = (e) => {
      const r = tiltCard.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      mx = (e.clientX - cx) / (r.width / 2);
      my = (e.clientY - cy) / (r.height / 2);
      mx = clamp(mx, -1, 1);
      my = clamp(my, -1, 1);
    };

    const onLeave = () => {
      mx = 0; my = 0;
    };

    window.addEventListener("mousemove", onMove);
    tiltCard.addEventListener("mouseleave", onLeave);

    const tick = () => {
      tx = lerp(tx, mx, 0.06);
      ty = lerp(ty, my, 0.06);
      rx = lerp(rx, ty * -8, 0.08);
      ry = lerp(ry, tx * 10, 0.08);

      tiltCard.style.transform =
        `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;

      requestAnimationFrame(tick);
    };
    tick();
  }

  /* ===============================
     HERO LIQUID CURSOR EFFECT
  =============================== */
  if (isIndex && SITE.heroCursor && SITE.heroCursor.enabled) {
    const canvas = document.getElementById("mm-hero-cursor");
    if (canvas) {
      const ctx = canvas.getContext("2d");

      const DPR = Math.min(window.devicePixelRatio || 1, 2);
      const resize = () => {
        const r = canvas.getBoundingClientRect();
        canvas.width = r.width * DPR;
        canvas.height = r.height * DPR;
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      };
      resize();
      window.addEventListener("resize", resize);

      let pointer = { x: 0, y: 0, vx: 0, vy: 0 };
      let active = false;

      canvas.addEventListener("mousemove", (e) => {
        const r = canvas.getBoundingClientRect();
        const nx = e.clientX - r.left;
        const ny = e.clientY - r.top;
        pointer.vx = nx - pointer.x;
        pointer.vy = ny - pointer.y;
        pointer.x = nx;
        pointer.y = ny;
        active = true;
      });

      canvas.addEventListener("mouseleave", () => {
        active = false;
      });

      const blobs = [];
      const MAX = 26;

      for (let i = 0; i < MAX; i++) {
        blobs.push({
          x: Math.random() * 100,
          y: Math.random() * 100,
          r: 40 + Math.random() * 80,
          a: 0.0
        });
      }

      const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!active) {
          requestAnimationFrame(draw);
          return;
        }

        ctx.globalCompositeOperation = "source-over";

        for (let i = 0; i < blobs.length; i++) {
          const b = blobs[i];

          b.x = lerp(b.x, pointer.x, 0.08);
          b.y = lerp(b.y, pointer.y, 0.08);

          const speed = Math.hypot(pointer.vx, pointer.vy);
          b.a = lerp(b.a, clamp(speed / 40, 0.05, 0.25), 0.15);

          const g = ctx.createRadialGradient(
            b.x, b.y, 0,
            b.x, b.y, b.r
          );

          g.addColorStop(0, `rgba(255,255,255,${b.a * 0.35})`);
          g.addColorStop(0.4, `rgba(58,124,255,${b.a * 0.25})`);
          g.addColorStop(0.7, `rgba(255,43,58,${b.a * 0.15})`);
          g.addColorStop(1, "rgba(0,0,0,0)");

          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }

        requestAnimationFrame(draw);
      };

      draw();
    }
  }

  /* ===============================
     STACK & DROP BACKGROUND (INDEX)
  =============================== */
  if (isIndex && SITE.background && SITE.background.stackDrop) {
    const canvas = document.getElementById("mm-bg-canvas");
    const ctx = canvas.getContext("2d");

    const DPR = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * DPR;
      canvas.height = window.innerHeight * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const tiles = [];
    const maxTiles = Math.floor((window.innerWidth * window.innerHeight) / 80000);
    const spawnInterval = 5000;

    let lastSpawn = 0;
    let dropping = false;

    function spawnTile() {
      const w = 80 + Math.random() * 120;
      const h = 40 + Math.random() * 80;

      tiles.push({
        x: Math.random() * (window.innerWidth - w),
        y: -h - 20,
        w, h,
        vy: 0,
        settled: false,
        accent: Math.random() < 0.12
      });
    }

    function update(dt) {
      const gravity = 0.25;

      let settledCount = 0;

      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];

        if (!t.settled || dropping) {
          t.vy += gravity;
          t.y += t.vy;

          if (!dropping && t.y > window.innerHeight - t.h - 20) {
            t.y = window.innerHeight - t.h - 20;
            t.vy = 0;
            t.settled = true;
          }

          if (dropping && t.y > window.innerHeight + 200) {
            t.dead = true;
          }
        }

        if (t.settled) settledCount++;
      }

      // Remove dead
      for (let i = tiles.length - 1; i >= 0; i--) {
        if (tiles[i].dead) tiles.splice(i, 1);
      }

      // Trigger drop if too many settled
      if (!dropping && settledCount > maxTiles * 0.7) {
        dropping = true;
        for (const t of tiles) {
          t.settled = false;
          t.vy = 0;
        }
      }

      // Reset after all gone
      if (dropping && tiles.length === 0) {
        dropping = false;
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const t of tiles) {
        ctx.save();

        ctx.globalAlpha = 0.6;

        if (t.accent) {
          ctx.strokeStyle = "rgba(255,43,58,0.45)";
        } else {
          ctx.strokeStyle = "rgba(120,150,255,0.25)";
        }

        ctx.lineWidth = 1.2;

        ctx.strokeRect(t.x, t.y, t.w, t.h);

        ctx.restore();
      }
    }

    function loop(ts) {
      if (!lastSpawn) lastSpawn = ts;

      if (ts - lastSpawn > spawnInterval && !dropping) {
        spawnTile();
        lastSpawn = ts;
      }

      update(16);
      draw();

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

})();

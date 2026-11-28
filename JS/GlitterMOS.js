// Decorations for the GlitterMOS page: glitter, sparkle trail and scroll effects.
(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    /* ---------- Scroll reveal ---------- */

    if (!reduceMotion && "IntersectionObserver" in window) {
        root.classList.add("gm-animate");

        const observer = new IntersectionObserver((entries) => {
            // Items that appear together come in one after another
            entries
                .filter((entry) => entry.isIntersecting)
                .forEach((entry, index) => {
                    const el = entry.target;
                    el.style.setProperty("--delay", `${index * 110}ms`);
                    el.classList.add("is-visible");
                    observer.unobserve(el);
                });
        }, { rootMargin: "0px 0px -8% 0px" });

        document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
    }

    /* ---------- Progress bar, parallax, timeline and nav highlight ---------- */

    const timeline = document.querySelector(".gm-timeline");
    const navLinks = [...document.querySelectorAll(".gm-links a")];
    let scrollQueued = false;

    function onScroll() {
        scrollQueued = false;
        const y = window.scrollY;
        const max = root.scrollHeight - window.innerHeight;

        root.style.setProperty("--gm-progress", max > 0 ? y / max : 0);
        document.querySelector(".gm-hero-inner")
            .style.setProperty("--gm-scroll", Math.min(y, window.innerHeight));

        if (timeline && !reduceMotion) {
            const box = timeline.getBoundingClientRect();
            const fill = (window.innerHeight * 0.7 - box.top) / box.height;
            timeline.style.setProperty("--gm-fill", Math.max(0, Math.min(1, fill)));
        }

        let current = null;
        navLinks.forEach((link) => {
            const section = document.querySelector(link.getAttribute("href"));
            if (section.getBoundingClientRect().top < window.innerHeight * 0.45) current = link;
        });
        navLinks.forEach((link) => link.classList.toggle("is-active", link === current));
    }

    window.addEventListener("scroll", () => {
        if (scrollQueued) return;
        scrollQueued = true;
        requestAnimationFrame(onScroll);
    }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    /* ---------- Panels tilt toward the mouse ---------- */

    if (hasMouse && !reduceMotion) {
        document.querySelectorAll(".gm-panel").forEach((panel) => {
            panel.addEventListener("pointermove", (event) => {
                const box = panel.getBoundingClientRect();
                const x = (event.clientX - box.left) / box.width;
                const y = (event.clientY - box.top) / box.height;

                panel.style.setProperty("--mx", `${x * 100}%`);
                panel.style.setProperty("--my", `${y * 100}%`);

                if (panel.classList.contains("gm-tilt")) {
                    panel.style.transform =
                        `perspective(800px) rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 10}deg) translateY(-6px)`;
                }
            });
            panel.addEventListener("pointerleave", () => {
                panel.style.transform = "";
            });
        });
    }

    /* ---------- Glitter ---------- */

    const dustCanvas = document.getElementById("gm-dust");
    const sparkleCanvas = document.getElementById("gm-sparkles");
    const dustCtx = dustCanvas.getContext("2d");
    const sparkleCtx = sparkleCanvas.getContext("2d");
    const colors = ["#ffffff", "#ff6ec7", "#ffd86e", "#6ef3ff", "#a678ff"];

    let width = 0;
    let height = 0;
    let flecks = [];
    let stars = [];
    let trail = [];

    const random = (min, max) => min + Math.random() * (max - min);
    const pick = (list) => list[Math.floor(Math.random() * list.length)];

    // Each star is drawn once, then reused (much faster than redrawing it every frame)
    const starSprites = colors.map((color) => {
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = 64;
        const ctx = sprite.getContext("2d");

        const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 20);
        glow.addColorStop(0, color);
        glow.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 64, 64);

        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.quadraticCurveTo(35, 29, 64, 32);
        ctx.quadraticCurveTo(35, 35, 32, 64);
        ctx.quadraticCurveTo(29, 35, 0, 32);
        ctx.quadraticCurveTo(29, 29, 32, 0);
        ctx.fill();
        return sprite;
    });

    function makeFleck() {
        return {
            x: random(0, width),
            y: random(0, height),
            size: random(1.2, 4.2),
            color: pick(colors),
            angle: random(0, Math.PI),
            phase: random(0, Math.PI * 2),
            speed: random(1, 3.5),
            fall: random(4, 16),
            depth: random(0.05, 0.3)
        };
    }

    function makeStar() {
        return {
            x: random(0, width),
            y: random(0, height),
            size: random(10, 28),
            sprite: pick(starSprites),
            phase: random(0, Math.PI * 2),
            speed: random(0.8, 2)
        };
    }

    function resize() {
        const widthChanged = window.innerWidth !== width;
        width = window.innerWidth;
        height = window.innerHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        [dustCanvas, sparkleCanvas].forEach((canvas) => {
            canvas.width = width * ratio;
            canvas.height = height * ratio;
            canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
        });

        // Phone address bars change the height while scrolling, so only reshuffle on width changes
        if (widthChanged) {
            flecks = Array.from({ length: Math.min(320, Math.round(width * height / 4500)) }, makeFleck);
            stars = Array.from({ length: Math.min(30, Math.round(width * height / 55000)) }, makeStar);
        }
        if (reduceMotion) draw(0, 0);
    }

    function addTrail(x, y, count, power) {
        for (let i = 0; i < count; i++) {
            const angle = random(0, Math.PI * 2);
            const velocity = random(10, power);
            trail.push({
                x,
                y,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                size: random(8, 22),
                sprite: pick(starSprites),
                life: 1
            });
        }
        if (trail.length > 150) trail.splice(0, trail.length - 150);
    }

    function draw(time, delta) {
        const scroll = window.scrollY;

        dustCtx.clearRect(0, 0, width, height);
        flecks.forEach((f) => {
            f.y += f.fall * delta;
            if (f.y > height + 10) f.y -= height + 20;

            // Flecks further "back" move less when scrolling
            const y = (((f.y - scroll * f.depth) % height) + height) % height;
            const flash = Math.pow((Math.sin(time * f.speed + f.phase) + 1) / 2, 3);

            dustCtx.save();
            dustCtx.translate(f.x, y);
            dustCtx.rotate(f.angle + time * 0.4);
            dustCtx.globalAlpha = 0.15 + flash * 0.85;
            dustCtx.fillStyle = f.color;
            const size = f.size * (0.8 + flash * 0.6);
            dustCtx.fillRect(-size / 2, -size / 2, size, size);
            dustCtx.restore();
        });

        sparkleCtx.clearRect(0, 0, width, height);
        stars.forEach((s) => {
            const pulse = Math.max(0, Math.sin(time * s.speed + s.phase));
            // Jump somewhere new while invisible
            if (pulse === 0 && Math.random() < 0.01) {
                s.x = random(0, width);
                s.y = random(0, height);
            }
            const size = s.size * pulse;
            sparkleCtx.globalAlpha = pulse * 0.85;
            sparkleCtx.drawImage(s.sprite, s.x - size / 2, s.y - size / 2, size, size);
        });

        trail = trail.filter((p) => p.life > 0);
        trail.forEach((p) => {
            p.life -= delta * 1.3;
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.vy += 60 * delta;
            const life = Math.max(0, p.life);
            const size = p.size * life;
            sparkleCtx.globalAlpha = life;
            sparkleCtx.drawImage(p.sprite, p.x - size / 2, p.y - size / 2, size, size);
        });
        sparkleCtx.globalAlpha = 1;
    }

    window.addEventListener("resize", resize);
    resize();

    if (!reduceMotion) {
        let last = performance.now();
        const loop = (now) => {
            const delta = Math.min((now - last) / 1000, 0.05);
            last = now;
            draw(now / 1000, delta);
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);

        // Sparkle trail behind the mouse, and a burst on every click
        let lastTrail = 0;
        window.addEventListener("pointermove", (event) => {
            if (event.timeStamp - lastTrail < 40) return;
            lastTrail = event.timeStamp;
            addTrail(event.clientX, event.clientY, 2, 50);
        }, { passive: true });
        window.addEventListener("pointerdown", (event) => {
            addTrail(event.clientX, event.clientY, 24, 190);
        }, { passive: true });
    }
})();

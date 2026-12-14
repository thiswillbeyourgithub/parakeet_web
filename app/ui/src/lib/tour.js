/**
 * tour.js: app-agnostic guided-tour engine (window.Tour). A verbatim copy of
 * WebSend's src/public/js/tour.js (same author): keep the two in sync, only this
 * header differs. Knows nothing about ParakeetWeb: the steps, their texts and
 * when to run them live in tourSteps.js. Imported for its side effect by
 * main.jsx, so it ships inside the hashed (SRI-checked) bundle.
 *
 *   Tour.start(steps, { labels, alive, onEnd })
 *   Tour.stop(reason)      ends the tour (reason is passed to onEnd)
 *   Tour.state()           null, or { index, total, id, waiting, interactive }
 *                          (used by test/e2e/guided-tour.spec.js)
 *
 * A step is { id, text, target?, before?, after?, interactive? }:
 *   text         string or function returning one (called when shown, so i18n
 *                is resolved in the current language).
 *   target       CSS selector. The step is skipped when nothing visible matches;
 *                without a target the bubble is centred on the dimmed page.
 *   before()     drives the real UI into the step's state (may return a Promise).
 *   after()      undoes it. Runs whenever the step is left: Next, Back, Skip, Esc.
 *   interactive  hands-on step: clicks reach the target through a hole in the
 *                shield, Next stays disabled, and the step advances once the
 *                target is clicked. Back and Skip always escape.
 *
 * Layout: a ring around the target whose huge box-shadow dims the rest of the
 * page, four transparent shields around the hole that swallow stray clicks,
 * and a caption bubble with Back / Skip / Next (Esc skips). For a moment after
 * each step change they follow the target frame by frame, then a 300 ms tick
 * re-places them (layout shifts, scroll, keyboard), and ends the tour if the
 * target vanished or opts.alive() turns false.
 *
 * While it runs: window.__TOUR_ACTIVE__ = true and <body class="touring">, so
 * updateCheck.js does not offer a reload over it.
 *
 * Written with Claude Code.
 */
(function () {
    'use strict';

    const PAD = 6;          // px between the target and the ring
    const GAP = 12;         // px between the ring and the bubble
    const FOLLOW_MS = 800;  // after a step change, re-place every frame for this long
    let run = null;         // { steps, opts, index, nodes, timer, waiting, onClick }

    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    function visibleTarget(step) {
        if (!step.target) return null;
        const node = document.querySelector(step.target);
        if (!node || !node.getClientRects().length) return null;
        const r = node.getBoundingClientRect();
        return r.width > 0 && r.height > 0 ? node : null;
    }

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function build() {
        const ring = el('div', 'tour-ring');
        const shields = [0, 1, 2, 3].map(() => el('div', 'tour-shield'));
        const bubble = el('div', 'tour-bubble');
        bubble.setAttribute('role', 'dialog');
        bubble.setAttribute('aria-live', 'polite');
        const text = el('p', 'tour-text');
        const count = el('span', 'tour-count');
        const back = el('button', 'tour-btn tour-back');
        const skip = el('button', 'tour-btn tour-skip');
        const next = el('button', 'tour-btn tour-next');
        [back, skip, next].forEach((b) => { b.type = 'button'; });
        skip.dataset.track = 'tour-skip';
        back.addEventListener('click', () => go(run.index - 1, -1));
        skip.addEventListener('click', () => stop('skip'));
        next.addEventListener('click', () => go(run.index + 1, 1));
        const bar = el('div', 'tour-bar');
        bar.append(count, back, skip, next);
        bubble.append(text, bar);
        document.body.append(ring, ...shields, bubble);
        return { ring, shields, bubble, text, count, back, skip, next };
    }

    /** Shields cover everything but `hole` (a rect, or null for a full cover). */
    function placeShields(hole) {
        const W = window.innerWidth, H = window.innerHeight;
        const rects = !hole ? [[0, 0, W, H], null, null, null] : [
            [0, 0, W, hole.top],                                     // above
            [0, hole.bottom, W, H - hole.bottom],                    // below
            [0, hole.top, hole.left, hole.height],                   // left
            [hole.right, hole.top, W - hole.right, hole.height],     // right
        ];
        run.nodes.shields.forEach((s, i) => {
            const r = rects[i];
            s.style.display = r ? '' : 'none';
            if (r) Object.assign(s.style, { left: r[0] + 'px', top: r[1] + 'px', width: Math.max(0, r[2]) + 'px', height: Math.max(0, r[3]) + 'px' });
        });
    }

    function place() {
        const { ring, bubble } = run.nodes;
        const step = run.steps[run.index];
        const node = visibleTarget(step);
        const W = window.innerWidth, H = window.innerHeight;
        const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
        if (!node) {
            ring.classList.add('tour-ring-empty');
            Object.assign(ring.style, { left: W / 2 + 'px', top: H / 2 + 'px', width: '0px', height: '0px' });
            placeShields(null);
            Object.assign(bubble.style, { left: Math.max(8, (W - bw) / 2) + 'px', top: Math.max(8, (H - bh) / 2) + 'px' });
            return;
        }
        const r = node.getBoundingClientRect();
        const hole = { left: r.left - PAD, top: r.top - PAD, right: r.right + PAD, bottom: r.bottom + PAD };
        hole.width = hole.right - hole.left;
        hole.height = hole.bottom - hole.top;
        ring.classList.remove('tour-ring-empty');
        Object.assign(ring.style, { left: hole.left + 'px', top: hole.top + 'px', width: hole.width + 'px', height: hole.height + 'px' });
        placeShields(step.interactive ? hole : null);
        // Below the target when it fits, else above, else pinned to the bottom.
        let top = hole.bottom + GAP;
        if (top + bh > H - 8) top = hole.top - GAP - bh >= 8 ? hole.top - GAP - bh : H - bh - 8;
        const left = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), W - bw - 8);
        Object.assign(bubble.style, { left: left + 'px', top: top + 'px' });
    }

    /** Re-place every animation frame for FOLLOW_MS, so the ring tracks a moving target. */
    function follow() {
        const until = performance.now() + FOLLOW_MS;
        const r = run;
        (function frame() {
            if (run !== r) return;
            place();
            if (performance.now() < until) requestAnimationFrame(frame);
        })();
    }

    function tick() {
        if (!run) return;
        const step = run.steps[run.index];
        if (run.opts.alive && !run.opts.alive()) return stop('page-changed');
        if (step.target && !run.waiting && !visibleTarget(step)) return stop('target-gone');
        place();
    }

    function leave() {
        const step = run.steps[run.index];
        if (run.onClick) { document.removeEventListener('click', run.onClick, true); run.onClick = null; }
        if (step && step.after) { try { step.after(); } catch (e) { console.warn('[tour] after()', e); } }
    }

    /** Show step `i`, skipping steps without a visible target in direction `dir`. */
    async function go(i, dir) {
        if (!run) return;
        if (i >= run.steps.length) return stop('done');
        if (i < 0) return;
        leave();
        const step = run.steps[i];
        run.index = i;
        run.waiting = true; // tick() must not end the tour while before() settles
        if (step.before) { try { await step.before(); } catch (e) { console.warn('[tour] before()', e); } }
        if (!run || run.index !== i) return; // stopped or moved on meanwhile
        const node = visibleTarget(step);
        if (step.target && !node) {
            run.waiting = false;
            if (dir < 0 && i === 0) return go(1, 1);
            return go(i + dir, dir);
        }
        if (node) node.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
        const { text, count, back, skip, next } = run.nodes;
        const L = run.opts.labels || {};
        text.textContent = typeof step.text === 'function' ? step.text() : step.text;
        count.textContent = (i + 1) + ' / ' + run.steps.length;
        back.textContent = L.back || 'Back';
        skip.textContent = L.skip || 'Skip';
        next.textContent = i === run.steps.length - 1 ? (L.done || 'Done') : (L.next || 'Next');
        back.disabled = i === 0;
        next.disabled = !!step.interactive;
        if (step.interactive) {
            // Capture phase, then a macrotask: the app's own click handler runs first.
            run.onClick = (ev) => {
                if (node.contains(ev.target)) setTimeout(() => { if (run && run.index === i) go(i + 1, 1); }, 0);
            };
            document.addEventListener('click', run.onClick, true);
        }
        run.waiting = false;
        follow();
        (step.interactive ? skip : next).focus({ preventScroll: true });
    }

    function onKey(ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); stop('skip'); }
    }

    function onScroll() { if (run) place(); }

    function stop(reason) {
        if (!run) return;
        const r = run;
        leave();
        run = null;
        clearInterval(r.timer);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', onScroll);
        window.removeEventListener('scroll', onScroll, true);
        const n = r.nodes;
        [n.ring, ...n.shields, n.bubble].forEach((x) => x.remove());
        document.body.classList.remove('touring');
        window.__TOUR_ACTIVE__ = false;
        const step = r.steps[r.index];
        if (r.opts.onEnd) { try { r.opts.onEnd(reason || 'stop', step && step.id); } catch (e) { console.warn('[tour] onEnd', e); } }
    }

    function start(steps, opts) {
        stop('restart');
        if (!steps || !steps.length) return;
        run = { steps, opts: opts || {}, index: -1, waiting: true, onClick: null };
        run.nodes = build();
        window.__TOUR_ACTIVE__ = true;
        document.body.classList.add('touring');
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', onScroll);
        window.addEventListener('scroll', onScroll, true);
        run.timer = setInterval(tick, 300);
        go(0, 1);
    }

    function state() {
        if (!run || run.index < 0) return null;
        const step = run.steps[run.index];
        return { index: run.index, total: run.steps.length, id: step.id, waiting: run.waiting, interactive: !!step.interactive };
    }

    window.Tour = { start, stop, state };
})();

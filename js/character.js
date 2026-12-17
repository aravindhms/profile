/**
 * Interactive Cursor-Tracking Character
 * Renders high-performance 60fps head/eye tracking using pre-rendered WebP frames.
 * Pauses automatically when settled, off-screen, or when tab is hidden.
 */
(function () {
    'use strict';

    const TOTAL_FRAMES = 64;
    const CROP_X = 280;
    const CROP_Y = 0;
    const CROP_SIZE = 720;
    const CHARACTER_SCALE = 0.78;
    const FACE_Y_PCT = 0.41;
    const DEADZONE_PCT = 0.22;
    const LERP_FACTOR = 0.26;
    const SETTLE_EPSILON = 0.004;

    function shortestAngleDiff(current, target) {
        let diff = (target - current) % (2 * Math.PI);
        if (diff < -Math.PI) diff += 2 * Math.PI;
        if (diff > Math.PI) diff -= 2 * Math.PI;
        return diff;
    }

    function angleToFrameIndex(angleRad, totalFrames) {
        let norm = angleRad % (2 * Math.PI);
        if (norm < 0) norm += 2 * Math.PI;
        return Math.round((norm / (2 * Math.PI)) * totalFrames) % totalFrames;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const canvas = document.getElementById('cursor-character');
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        const centerFrame = new Image();
        const frames = new Array(TOTAL_FRAMES);
        let isCenterLoaded = false;
        let isVisible = true;
        let animationId = null;

        // Cached layout rect to avoid forced reflows inside rAF
        let cachedRect = canvas.getBoundingClientRect();

        // Pointer & interpolation state
        let mouseX = null;
        let mouseY = null;
        let isPointerActive = false;
        let smoothedAngle = 0;
        let idleTimer = null;
        let lastDrawnKey = null; // 'center' or frame index 0..63

        function updateCachedRect() {
            cachedRect = canvas.getBoundingClientRect();
        }

        function resizeCanvas() {
            updateCachedRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.round(cachedRect.width || 300);
            const h = Math.round(cachedRect.height || 300);

            if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
                canvas.width = w * dpr;
                canvas.height = h * dpr;
                lastDrawnKey = null; // force redraw at new resolution
            }
        }

        function renderFrame(img, key) {
            if (!img || !img.complete || img.naturalWidth === 0) return;
            if (key === lastDrawnKey) return;

            const w = canvas.width;
            const h = canvas.height;

            ctx.fillStyle = '#0e0f13';
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
            ctx.clip();

            const drawSize = w * CHARACTER_SCALE;
            const drawX = (w - drawSize) / 2;
            const drawY = h - drawSize;

            ctx.drawImage(img, CROP_X, CROP_Y, CROP_SIZE, CROP_SIZE, drawX, drawY, drawSize, drawSize);
            ctx.restore();

            lastDrawnKey = key;
        }

        function scheduleTick() {
            if (!animationId && isVisible && !document.hidden) {
                animationId = requestAnimationFrame(animate);
            }
        }

        function animate() {
            animationId = null;
            if (!isVisible || document.hidden) return;

            const rect = cachedRect;
            if (!rect || rect.width === 0) {
                updateCachedRect();
                return;
            }

            const faceScreenX = rect.left + rect.width * 0.50;
            const faceScreenY = rect.top + rect.height * ((1 - CHARACTER_SCALE) + CHARACTER_SCALE * FACE_Y_PCT);

            const curX = mouseX !== null ? mouseX : faceScreenX;
            const curY = mouseY !== null ? mouseY : faceScreenY;

            const dx = curX - faceScreenX;
            const dy = curY - faceScreenY;
            const distance = Math.hypot(dx, dy);
            const deadzoneThreshold = rect.width * DEADZONE_PCT;

            if (!isPointerActive || distance < deadzoneThreshold) {
                renderFrame(centerFrame, 'center');
                return;
            }

            const targetAngle = Math.atan2(dy, dx);
            const diff = shortestAngleDiff(smoothedAngle, targetAngle);
            const isSettled = Math.abs(diff) < SETTLE_EPSILON;

            smoothedAngle = isSettled ? targetAngle : smoothedAngle + diff * LERP_FACTOR;

            const frameIndex = angleToFrameIndex(smoothedAngle, TOTAL_FRAMES);
            const chosen = frames[frameIndex];
            if (chosen && chosen.complete && chosen.naturalWidth > 0) {
                renderFrame(chosen, frameIndex);
            } else if (isCenterLoaded) {
                renderFrame(centerFrame, 'center');
            }

            if (!isSettled) {
                animationId = requestAnimationFrame(animate);
            }
        }

        // Preload Center Frame first
        centerFrame.src = 'assets/frames/center.webp';
        centerFrame.onload = () => {
            isCenterLoaded = true;
            resizeCanvas();
            renderFrame(centerFrame, 'center');
        };

        // Preload 64 circular directional frames
        for (let i = 0; i < TOTAL_FRAMES; i++) {
            const img = new Image();
            const padded = i.toString().padStart(2, '0');
            img.src = `assets/frames/frame_${padded}.webp`;
            frames[i] = img;
        }

        function setPointerPos(x, y) {
            mouseX = x;
            mouseY = y;
            isPointerActive = true;
            scheduleTick();

            if (idleTimer) clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
                isPointerActive = false;
                scheduleTick();
            }, 3000);
        }

        window.addEventListener('pointermove', (e) => {
            setPointerPos(e.clientX, e.clientY);
        }, { passive: true });

        window.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches[0]) {
                setPointerPos(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (e.touches && e.touches[0]) {
                setPointerPos(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });

        window.addEventListener('touchend', () => {
            setTimeout(() => {
                isPointerActive = false;
                scheduleTick();
            }, 1200);
        }, { passive: true });

        window.addEventListener('scroll', updateCachedRect, { passive: true });
        window.addEventListener('resize', () => {
            resizeCanvas();
            scheduleTick();
        }, { passive: true });
        window.addEventListener('orientationchange', () => {
            resizeCanvas();
            scheduleTick();
        });

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                scheduleTick();
            } else if (animationId) {
                cancelAnimationFrame(animationId);
                animationId = null;
            }
        });

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    isVisible = entry.isIntersecting;
                    if (isVisible) {
                        updateCachedRect();
                        scheduleTick();
                    } else if (animationId) {
                        cancelAnimationFrame(animationId);
                        animationId = null;
                    }
                });
            }, { threshold: 0.05 });
            observer.observe(canvas);
        } else {
            scheduleTick();
        }
    });
})();

document.addEventListener('DOMContentLoaded', () => {
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // Mobile Menu Toggle
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileBtn && navLinks) {
        mobileBtn.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            mobileBtn.textContent = isOpen ? '✕' : '☰';
            mobileBtn.setAttribute('aria-expanded', String(isOpen));
        });

        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                mobileBtn.textContent = '☰';
                mobileBtn.setAttribute('aria-expanded', 'false');
            });
        });
    }

    // Scroll Animations
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('scroll-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    const animatedElements = [
        { selector: '.section-title', class: 'fade-up' },
        { selector: '.timeline-item', class: 'slide-in-left' },
        { selector: '.skill-category-card', class: 'fade-up' },
        { selector: '.project-card', class: 'fade-up' },
        { selector: '.hobby-card', class: 'fade-up' }
    ];

    animatedElements.forEach(item => {
        document.querySelectorAll(item.selector).forEach((el, index) => {
            if (prefersReducedMotion) return;
            el.classList.add('scroll-hidden', item.class);

            if (item.selector === '.project-card' || item.selector === '.hobby-card' || item.selector === '.skill-category-card') {
                el.classList.add(`delay-${(index % 3 + 1) * 100}`);
            }

            if (item.selector === '.timeline-item' && index % 2 !== 0) {
                el.classList.remove('slide-in-left');
                el.classList.add('slide-in-right');
            }

            observer.observe(el);
        });
    });

    // Back to Top Button
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        }, { passive: true });

        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Unified High-DPI Particle Animation (pauses when tab hidden or reduced-motion enabled)
    const canvas = document.getElementById('particles-canvas');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    if (canvas && ctx) {
        let particlesArray = [];
        let viewW = window.innerWidth;
        let viewH = window.innerHeight;
        let particleRafId = null;

        class Particle {
            constructor() {
                this.x = Math.random() * viewW;
                this.y = Math.random() * viewH;
                this.size = Math.random() * 2 + 1;
                this.speedX = Math.random() * 1 - 0.5;
                this.speedY = Math.random() * 1 - 0.5;
                this.color = 'rgba(100, 255, 218, 0.6)';
            }
            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                if (this.x > viewW || this.x < 0) this.speedX = -this.speedX;
                if (this.y > viewH || this.y < 0) this.speedY = -this.speedY;
            }
            draw() {
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function initParticles() {
            particlesArray = [];
            const numberOfParticles = Math.min(90, Math.floor((viewW * viewH) / 16000));
            for (let i = 0; i < numberOfParticles; i++) {
                particlesArray.push(new Particle());
            }
        }

        function resizeParticlesCanvas() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            viewW = Math.max(1, window.innerWidth);
            viewH = Math.max(1, window.innerHeight);

            canvas.width = Math.floor(viewW * dpr);
            canvas.height = Math.floor(viewH * dpr);
            canvas.style.width = `${viewW}px`;
            canvas.style.height = `${viewH}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            initParticles();
        }

        function animateParticles() {
            if (document.hidden || prefersReducedMotion) {
                particleRafId = null;
                return;
            }
            ctx.clearRect(0, 0, viewW, viewH);
            for (let i = 0; i < particlesArray.length; i++) {
                particlesArray[i].update();
                particlesArray[i].draw();

                for (let j = i + 1; j < particlesArray.length; j++) {
                    const dx = particlesArray[i].x - particlesArray[j].x;
                    const dy = particlesArray[i].y - particlesArray[j].y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < 14400) {
                        const distance = Math.sqrt(distSq);
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(100, 255, 218, ${0.4 - distance / 1000})`;
                        ctx.lineWidth = 0.8;
                        ctx.moveTo(particlesArray[i].x, particlesArray[i].y);
                        ctx.lineTo(particlesArray[j].x, particlesArray[j].y);
                        ctx.stroke();
                    }
                }
            }
            particleRafId = requestAnimationFrame(animateParticles);
        }

        resizeParticlesCanvas();
        if (!prefersReducedMotion) {
            particleRafId = requestAnimationFrame(animateParticles);
        } else {
            particlesArray.forEach(p => p.draw());
        }

        window.addEventListener('resize', resizeParticlesCanvas, { passive: true });
        window.addEventListener('orientationchange', resizeParticlesCanvas);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && !prefersReducedMotion && !particleRafId) {
                particleRafId = requestAnimationFrame(animateParticles);
            } else if (document.hidden && particleRafId) {
                cancelAnimationFrame(particleRafId);
                particleRafId = null;
            }
        });
    }

    // Typing Animation
    class TypeWriter {
        constructor(txtElement, words, wait = 2000) {
            this.txtElement = txtElement;
            this.span = document.createElement('span');
            this.span.className = 'txt';
            this.txtElement.textContent = '';
            this.txtElement.appendChild(this.span);
            this.words = words;
            this.txt = '';
            this.wordIndex = 0;
            this.wait = parseInt(wait, 10);
            this.isDeleting = false;
            this.type();
        }

        type() {
            const current = this.wordIndex % this.words.length;
            const fullTxt = this.words[current];

            this.txt = this.isDeleting
                ? fullTxt.substring(0, this.txt.length - 1)
                : fullTxt.substring(0, this.txt.length + 1);

            this.span.textContent = this.txt;

            let typeSpeed = this.isDeleting ? 50 : 100;

            if (!this.isDeleting && this.txt === fullTxt) {
                typeSpeed = this.wait;
                this.isDeleting = true;
            } else if (this.isDeleting && this.txt === '') {
                this.isDeleting = false;
                this.wordIndex++;
                typeSpeed = 500;
            }

            setTimeout(() => this.type(), typeSpeed);
        }
    }

    const txtElement = document.querySelector('.typing-text');
    const words = [
        'Senior Application / Production Support Engineer',
        'SRE Operations Specialist',
        'Automation & Reliability Engineer',
        'Python & UNIX Shell Scripting',
        'Incident, Problem & Change (ITIL)',
        'Cloud Curious (Azure)',
        'Hobby Photographer'
    ];

    if (txtElement) {
        new TypeWriter(txtElement, words, 2000);
    }

    // Async Contact Form Submission with Inline Status
    const contactForm = document.querySelector('.contact-form');
    const formStatus = document.getElementById('form-status');
    if (contactForm && formStatus) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
            formStatus.textContent = '';
            formStatus.className = 'form-status';

            try {
                const response = await fetch(contactForm.action, {
                    method: 'POST',
                    body: new FormData(contactForm),
                    headers: { Accept: 'application/json' }
                });
                if (response.ok) {
                    contactForm.reset();
                    formStatus.textContent = 'Message sent! Thanks for reaching out — I will get back to you soon.';
                    formStatus.classList.add('success');
                } else {
                    formStatus.textContent = 'Something went wrong. Please email aravindhms1@gmail.com directly.';
                    formStatus.classList.add('error');
                }
            } catch {
                formStatus.textContent = 'Network error. Please email aravindhms1@gmail.com directly.';
                formStatus.classList.add('error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
});

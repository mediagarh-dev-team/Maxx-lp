// Google Apps Script ka Web App URL yahan paste karein (/exec par khatam hota hai)
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyOhOGfdvmU7J1sWheOnF7oa9r3iiYnnhGn7llZAD4Za_eg0qwFp3nw6Md_llE0D2Sz/exec';
const THANK_YOU_PAGE = 'thank-you.html';

// Enquiry panel + form
(function () {
    const panel = document.getElementById('enquiryPanel');
    const form = document.getElementById('enquiryForm');
    if (!panel || !form) return;

    const sideTab = document.querySelector('.side-tab');
    const closeBtn = document.querySelector('.panel-close');
    const message = form.querySelector('.form-message');
    const submitBtn = form.querySelector('[type="submit"]');
    const desktop = window.matchMedia('(min-width: 992px)');

    let openedAt = window.scrollY;   // panel kis scroll position par khula
    let closedByUser = false;

    function setPanel(open) {
        panel.classList.toggle('open', open);
        document.body.classList.toggle('panel-open', open);
        sideTab.setAttribute('aria-expanded', String(open));
        if (open) openedAt = window.scrollY;
    }

    // Saare enquiry buttons
    document.querySelectorAll('.js-enquire').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (desktop.matches) {
                closedByUser = false;
                setPanel(true);
                setTimeout(function () { form.elements['name'].focus({ preventScroll: true }); }, 100);
            } else {
                panel.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    function closeByUser() {
        closedByUser = true;
        setPanel(false);
        sideTab.focus({ preventScroll: true });
    }
    closeBtn.addEventListener('click', closeByUser);
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && panel.classList.contains('open')) closeByUser();
    });

    // Scroll par hide, top par wapas aane par show
    window.addEventListener('scroll', function () {
        if (!desktop.matches) return;
        const isOpen = panel.classList.contains('open');
        const typing = panel.contains(document.activeElement) &&
            Array.from(form.querySelectorAll('.form-control')).some(function (i) { return i.value; });

        if (isOpen && !typing && Math.abs(window.scrollY - openedAt) > 60) {
            if (panel.contains(document.activeElement)) document.activeElement.blur();
            setPanel(false);
        } else if (!isOpen && !closedByUser && window.scrollY < 20) {
            setPanel(true);
        }
    }, { passive: true });

    // Default: hero par form open
    function init() { setPanel(desktop.matches && window.scrollY < 60 && !closedByUser); }
    desktop.addEventListener('change', init);
    init();

    // Mobile number: sirf 10 digit (+91 ya 0 apne aap hat jayega)
    form.elements['mobile'].addEventListener('input', function () {
        let digits = this.value.replace(/\D/g, '');
        if (digits.length > 10) digits = digits.replace(/^(91|0)/, '');
        this.value = digits.slice(0, 10);
    });

    function setLoading(loading) {
        submitBtn.disabled = loading;
        submitBtn.textContent = loading ? 'Submitting...' : 'Submit Enquiry';
    }

    // Submit: Google Sheet me save, phir thank you page
    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (submitBtn.disabled) return;
        message.textContent = '';

        // khali space wali entry na jaye
        form.querySelectorAll('.form-control').forEach(function (i) { i.value = i.value.trim(); });

        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        const data = new URLSearchParams(new FormData(form));
        data.append('pageurl', window.location.href);
        setLoading(true);

        try {
            const response = await fetch(SCRIPT_URL, { method: 'POST', body: data });
            const result = await response.json();
            if (!result.ok) throw new Error(result.error);

            sessionStorage.setItem('maxxLead', JSON.stringify({
                name: data.get('name'),
                email: data.get('email'),
                mobile: data.get('mobile')
            }));
            form.reset()
            window.location.href = THANK_YOU_PAGE;
        } catch (error) {
            console.error(error);
            message.textContent = 'Something went wrong. Please try again or call +91-9805968100.';
            setLoading(false);
        }
    });

    // Back button se wapas aane par button reset
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) { form.reset(); form.classList.remove('was-validated'); setLoading(false); }
    });
})();

(function () {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.remove('is-hidden');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.15 });

    document.querySelectorAll('.reveal').forEach(function (el) {
        el.classList.add('is-hidden');
        observer.observe(el);
    });
})();
(() => {
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const analyticsConsent = $('#analytics-consent');
  if (analyticsConsent && ['http:', 'https:'].includes(location.protocol)) {
    initAnalyticsConsent(analyticsConsent);
  }
  const slider = $('.slider');
  if (slider) initCarousel(slider);

  const oliviaLauncher = $('[data-open-olivia]');
  if (oliviaLauncher && ['http:', 'https:'].includes(location.protocol)) {
    const panel = $('#olivia-panel');
    const frame = panel.querySelector('iframe');
    const checkAvailability = async () => {
      try {
        const response = await fetch('/api/olivia/status/', { signal: AbortSignal.timeout(6500) });
        oliviaLauncher.dataset.available = String(response.ok && (await response.json()).available === true);
      } catch {
        oliviaLauncher.dataset.available = 'false';
      }
    };
    oliviaLauncher.hidden = false;
    checkAvailability();
    window.addEventListener('online', checkAvailability);
    window.addEventListener('offline', () => { oliviaLauncher.dataset.available = 'false'; });
    oliviaLauncher.onclick = () => {
      if (frame.hasAttribute('src')) {
        frame.contentWindow.postMessage('olivia:refresh', location.origin);
      } else {
        frame.src = frame.dataset.widgetUrl;
      }
      panel.showModal();
      oliviaLauncher.setAttribute('aria-expanded', 'true');
      checkAvailability();
    };
    panel.addEventListener('close', () => oliviaLauncher.setAttribute('aria-expanded', 'false'));
    window.addEventListener('message', event => {
      if (event.origin === location.origin && event.source === frame.contentWindow && event.data === 'olivia:close') {
        panel.close();
      }
    });
  }

  function initAnalyticsConsent(panel) {
    const preferences = $('#analytics-preferences');
    const preferenceKey = 'o7:analytics-consent';
    const preferenceDuration = 180 * 24 * 60 * 60 * 1000;
    let tagLoaded = false;

    function readPreference() {
      try {
        const preference = JSON.parse(localStorage.getItem(preferenceKey));
        return preference?.expiresAt > Date.now() ? preference.choice : null;
      } catch {
        return null;
      }
    }

    function loadTag() {
      if (tagLoaded) return;
      tagLoaded = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(panel.dataset.gtmId);
      document.head.append(script);
    }

    function togglePanel(open) {
      panel.hidden = !open;
      preferences.setAttribute('aria-expanded', String(open));
    }

    function syncPreference(choice) {
      togglePanel(choice === null);
      if (choice === 'granted') loadTag();
      else if (tagLoaded) {
        window['ga-disable-' + panel.dataset.measurementId] = true;
        location.reload();
      }
    }

    preferences.hidden = false;
    preferences.addEventListener('click', () => {
      togglePanel(panel.hidden);
      if (!panel.hidden) panel.querySelector('button').focus();
    });
    panel.querySelectorAll('[data-analytics-choice]').forEach(button => {
      button.addEventListener('click', () => {
        const { analyticsChoice: choice } = button.dataset;
        try {
          localStorage.setItem(preferenceKey, JSON.stringify({
            choice,
            expiresAt: Date.now() + preferenceDuration,
          }));
        } catch {
          // Apply the choice for this page if persistent storage is unavailable.
        }
        syncPreference(choice);
      });
    });
    window.addEventListener('storage', event => {
      if (event.key === preferenceKey || event.key === null) syncPreference(readPreference());
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) syncPreference(readPreference());
    });
    syncPreference(readPreference());
  }

  function initCarousel(slider) {
    const frames = all('.frame');
    const steps = all('[data-step]');
    const play = $('[data-stop]');
    const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
    let running = !reducedMotion.matches;
    let timer, current = 0, begin;
    function schedule() {
      clearTimeout(timer);
      slider.classList.toggle('paused', !running);
      play.setAttribute('aria-label',running ? play.dataset.stop : play.dataset.play);
      if (running && !document.hidden) {
        timer = setTimeout(() => show(current + 1, false), 9600);
      }
    }
    function show(index, manual = true) {
      if (manual) running = false;
      current = (index + frames.length) % frames.length;
      frames.forEach((frame,i) => {
        frame.classList.toggle('current',i===current);
        frame.inert = i!==current;
        frame.setAttribute('aria-hidden',String(i!==current));
        steps[i].setAttribute('aria-pressed',String(i===current));
      });
      schedule();
    }
    play.onclick = () => {running = !running; schedule()};
    $('[data-prev]').onclick = () => show(current-1);
    $('[data-next]').onclick = () => show(current+1);
    steps.forEach((button,i) => button.onclick = () => show(i));
    slider.addEventListener('keydown', event => {
      if (['ArrowRight','ArrowLeft'].includes(event.key)) {
        show(current+(event.key==='ArrowRight'?1:-1));
        steps[current].focus({preventScroll:true});
      }
    });
    slider.addEventListener('focusin', e => {
      if (e.target.closest('.message')) { running=false; schedule() }
    });
    slider.addEventListener('touchstart', e => {begin=e.touches[0]}, {passive:true});
    slider.addEventListener('touchend', e => {
      if (!begin) return;
      const delta=begin.clientX-e.changedTouches[0].clientX;
      if (Math.abs(delta)>55 && Math.abs(delta)>Math.abs(begin.clientY-e.changedTouches[0].clientY)*1.5) show(current+Math.sign(delta));
      begin=null;
    },{passive:true});
    document.addEventListener('visibilitychange',schedule);
    reducedMotion.addEventListener('change', event => {
      if (!event.matches) return;
      running = false;
      schedule();
    });
    schedule();
  }

  const clocks=all('time').map(el=>[el,new Intl.DateTimeFormat('fr-FR',{timeZone:el.dataset.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})]);
  function clock(){clocks.forEach(([el,formatter])=>el.textContent=formatter.format(new Date()))}
  if (clocks.length) {
    clock();
    setInterval(clock,10000);
  }

  function tabs(buttons,select){
    buttons.forEach((btn,i)=>btn.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      select(i);
    });
  }
  tabs(all('[data-product]'),i=>all('.product').forEach((el,n)=>el.hidden=n!==i));
  const search = $('#project-search');
  if (search) {
    const normalize = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
    const projects = all('.project').map(card => ({ card, text: normalize(card.dataset.search) }));
    const filters = all('[data-filter]');
    const count = $('#project-count');
    const empty = $('#project-empty');
    let category = 'all';

    function showMatches() {
      const terms = normalize(search.value).match(/[\p{L}\p{N}]+/gu) ?? [];
      let visible = 0;
      for (const { card, text } of projects) {
        const matchesCategory = category === 'all' || card.dataset.category === category;
        card.hidden = !matchesCategory || !terms.every(term => text.includes(term));
        if (!card.hidden) visible++;
      }
      count.textContent = (visible === 1 ? count.dataset.one : count.dataset.many).replace('#', visible);
      empty.hidden = visible > 0;
    }
    search.addEventListener('input', showMatches);
    tabs(filters, index => {
      category = filters[index].dataset.filter;
      showMatches();
    });

    all('[data-project-preview]').forEach(button => button.onclick = () => {
      const project = button.closest('.project');
      const title = project.querySelector('h3').textContent;
      $('#projectName').textContent = title;
      $('#zoom img').src = button.querySelector('img').src;
      $('#zoom img').alt = title;
      const site = project.querySelector('[data-project-link]');
      $('#project-site').hidden = !site;
      if (site) $('#project-site').href = site.href;
      else $('#project-site').removeAttribute('href');
      $('#zoom').showModal();
    });
  }
  const contactForm = $('#contact-form');
  function menus(which){
    $('#links').classList.toggle('show',which==='nav');
    $('#burger').setAttribute('aria-expanded',String(which==='nav'));
    $('#langs').hidden=which!=='lang';
    $('.langBtn').setAttribute('aria-expanded',String(which==='lang'));
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menus()});
  document.addEventListener('click',e=>{
    const hit=s=>e.target.closest(s);
    if(hit('#burger'))return menus($('#links').classList.contains('show')?'':'nav');
    if(hit('.langBtn'))return menus($('#langs').hidden?'lang':'');
    menus();
    const contactLink = hit('[data-contact]');
    if (contactLink && contactForm) {
      const zoom = $('#zoom');
      if (zoom?.open) zoom.close();
      const subject = Array.from(contactForm.elements.subject.options)
        .find(option => option.dataset.key === contactLink.dataset.contact);
      const country = Array.from(contactForm.elements.country.options)
        .find(option => option.dataset.key && option.dataset.key === contactLink.dataset.country);
      if (subject) contactForm.elements.subject.value = subject.value;
      if (country) contactForm.elements.country.value = country.value;
      $('#contact-title').focus({ preventScroll: true });
    }
    if(hit('[data-close]'))hit('dialog').close();
    if(e.target.tagName==='DIALOG'){
      const r=e.target.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
    }
  });
  if (contactForm) {
    const submit = contactForm.querySelector('[type="submit"]');
    const submitLabel = submit.textContent;
    const status = contactForm.querySelector('[role="status"]');

    contactForm.addEventListener('input', () => {
      status.textContent = '';
      for (const field of [contactForm.elements.name, contactForm.elements.message]) {
        const needsText = field.value && !field.value.trim();
        field.setCustomValidity(needsText ? field.labels[0].textContent.trim() : '');
      }
    });

    contactForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;

      submit.disabled = true;
      submit.textContent = submit.dataset.sending;
      status.textContent = '';

      const data = new FormData(contactForm);
      for (const name of ['name', 'email', 'phone', 'message']) {
        data.set(name, data.get(name).trim());
      }

      try {
        const response = await fetch(contactForm.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: data,
          signal: AbortSignal.timeout(15000),
        });
        if (response.ok) {
          contactForm.reset();
          status.dataset.state = 'success';
          status.textContent = status.dataset.success;
        } else {
          status.dataset.state = 'error';
          status.textContent = response.status === 429 ? status.dataset.rateLimit : status.dataset.error;
        }
      } catch {
        status.dataset.state = 'error';
        status.textContent = status.dataset.error;
      } finally {
        submit.disabled = false;
        submit.textContent = submitLabel;
      }
    });
  }
})();

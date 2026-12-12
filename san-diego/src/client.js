(() => {
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const slider = $('.slider');
  if (slider) initCarousel(slider);

  const oliviaLauncher = $('[data-open-olivia]');
  if (oliviaLauncher && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
    const panel = $('#olivia-panel');
    const frame = panel.querySelector('iframe');
    oliviaLauncher.hidden = false;
    oliviaLauncher.onclick = () => {
      if (!frame.hasAttribute('src')) frame.src = frame.dataset.widgetUrl;
      panel.showModal();
      oliviaLauncher.setAttribute('aria-expanded', 'true');
    };
    panel.addEventListener('close', () => oliviaLauncher.setAttribute('aria-expanded', 'false'));
    window.addEventListener('message', event => {
      if (event.origin === location.origin && event.source === frame.contentWindow && event.data === 'olivia:close') {
        panel.close();
      }
    });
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
    const btn=hit('[data-contact]');
    if(btn){
      const zoom = $('#zoom');
      if (zoom?.open) zoom.close();
      $('#subject').value=btn.dataset.contact;
      $('#country').value=btn.dataset.country??'';
      $('#status').replaceChildren();
      $('#contact').showModal();
    }
    if(hit('[data-close]'))hit('dialog').close();
    if(e.target.tagName==='DIALOG'){
      const r=e.target.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
    }
  });
  const subject=()=>$('#subject').selectedOptions[0].textContent+' · '+$('#country').selectedOptions[0].textContent;
  const body=()=>$('#message').value.trim()+'\n\n'+$('#name').value.trim();
  $('#name').oninput=()=>$('#name').setCustomValidity($('#name').value.trim()?'':$('#name').parentNode.textContent.trim());
  $('#message').oninput=()=>$('#message').setCustomValidity($('#message').value.trim()?'':$('#message').parentNode.textContent.trim());
  $('form').oninput=()=>$('#status').replaceChildren();
  $('form').onsubmit=e=>{
    e.preventDefault();
    location.href=$('#address').href+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(body());
  };
  $('#copy').onclick=async()=>{
    if(!$('form').reportValidity())return;
    const msg=$('#address').textContent+'\n'+subject()+'\n\n'+body();
    const status=$('#status');
    try{await navigator.clipboard.writeText(msg);status.textContent=status.dataset.success}
    catch(e){
      const area=document.createElement('textarea');
      area.readOnly=true;area.value=msg;status.textContent=status.dataset.manual;status.append(area);area.select();
    }
  };
})();

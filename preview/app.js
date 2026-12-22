import { demos } from './demos.js';
import { buildSlides, legacySlides } from './presentation.js';
const $ = selector => document.querySelector(selector);
const el = (tag, cls, value) => { const node = document.createElement(tag); if (cls) node.className = cls; if (value !== undefined) node.textContent = value; return node; };
const authURL = 'https://pklhpxbdnxlomctnvikm.supabase.co/auth/v1';
// Public browser key for the isolated preview project. Never a service-role key.
const publicKey = 'sb_publishable_Sas8xzsHvBbvuZYnsFrmCA_lBOv7k9s';
const authStorage = 'elearn-preview-session';
let session; try { session = JSON.parse(sessionStorage.getItem(authStorage)); } catch { session = null; }
let selectedCategory = 'all', current = null, position = 0, pendingAction = null, authMode = 'login', toastTimer, processing = false;
const attempts = new Map();
function saveSession(value) { session = value; if (value) sessionStorage.setItem(authStorage, JSON.stringify(value)); else sessionStorage.removeItem(authStorage); $('#account').textContent = value ? 'Sair ↗' : 'Entrar ↗'; }
saveSession(session);
function notify(message) { const node = $('#toast'); node.textContent = message; node.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => node.hidden = true, 7000); }
function authDialog(action) { pendingAction = action; $('#auth-dialog').showModal(); }
async function token() {
  if (!session?.access_token) throw Object.assign(new Error('Entre na sua conta de teste para continuar.'), { status: 401 });
  if (session.expires_at * 1000 < Date.now() + 30000) {
    const r = await fetch(`${authURL}/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    if (!r.ok) { saveSession(null); throw Object.assign(new Error('Sua sessão expirou. Entre novamente.'), { status: 401 }); }
    saveSession(await r.json());
  }
  return session.access_token;
}
async function api(path, data) {
  const r = await fetch(path, { method: data === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${await token()}`, ...(data === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  const value = await r.json();
  if (!r.ok) throw Object.assign(new Error(value.error || 'Não foi possível concluir. Tente novamente.'), { status: r.status });
  return value;
}
function guard(action) { if (!session) { authDialog(action); return; } Promise.resolve(action()).catch(error => { notify(error.message); if (error.status === 401) authDialog(action); }); }

function card(item, isDemo = true) {
  const article = el('article', 'course-card');
  const cover = el('div', `cover ${item.cover || 'tecnologia'}`);
  cover.append(el('span', 'card-category', item.categoryLabel || 'MEU CURSO'));
  const graphic = el('div', 'cover-graphic'); graphic.setAttribute('aria-hidden', 'true'); graphic.append(el('span', 'cover-symbol', item.icon || '↗')); cover.append(graphic);
  const body = el('div', 'card-content'); const kicker = el('div', 'card-kicker'); kicker.append(el('span', '', isDemo ? 'AULA DE DEMONSTRAÇÃO' : 'SEU CURSO'), el('span', '', 'NO SEU RITMO'));
  body.append(kicker, el('h3', '', item.title), el('p', '', item.description || 'Continue aprendendo uma etapa por vez.'));
  const bottom = el('div', 'card-bottom'); bottom.append(el('span', '', item.label || 'Abrir apresentação'));
  const button = el('button', '', '↗'); button.setAttribute('aria-label', `Abrir ${item.title}`); button.onclick = () => isDemo ? openDemo(item.id) : guard(() => openCourse(item.id)); bottom.append(button); body.append(bottom); article.append(cover, body); return article;
}
function renderCatalog() {
  const query = $('#search').value.toLocaleLowerCase('pt');
  const items = demos.filter(item => (selectedCategory === 'all' || item.category === selectedCategory) && `${item.title} ${item.description}`.toLocaleLowerCase('pt').includes(query));
  $('#demo-grid').replaceChildren(...items.map(item => card(item))); $('#no-results').hidden = !!items.length;
}
async function library() {
  const target = $('#library-content'); target.replaceChildren(); $('#jobs').replaceChildren();
  if (!session) {
    const state = el('div', 'empty-state'); state.append(el('h2', '', 'Seu caminho começa aqui.'), el('p', '', 'Entre na sua conta de teste para encontrar os seus cursos.'));
    const button = el('button', 'button dark', 'Entrar na minha conta →'); button.onclick = () => authDialog(library); state.append(button); target.append(state); return;
  }
  target.append(el('p', 'muted', 'Buscando seus cursos…'));
  try {
    const result = await api('/api/learning'); target.replaceChildren(...result.courses.map(item => card(item, false)));
    if (!result.courses.length) { const empty = el('div', 'empty-state'); empty.append(el('h2', '', 'Sua próxima habilidade ainda é uma ideia.'), el('p', '', 'Crie um curso com o tema que faz sentido para você.')); const b = el('button', 'button dark', 'Criar meu primeiro curso →'); b.onclick = () => guard(createDialog); empty.append(b); target.append(empty); }
    result.jobs.forEach(job => { const row = el('article'); const copy = el('div'); copy.append(el('strong', '', job.topic), el('small', '', `${job.completed_modules} de ${job.total_modules || '…'} módulos · ${job.status === 'failed' ? 'interrompido, pode retomar' : 'em preparação'}`)); const b = el('button', 'button outline', 'Retomar →'); b.onclick = () => guard(() => runGeneration(job.id, b)); row.append(copy, b); $('#jobs').append(row); });
  } catch (error) { target.replaceChildren(el('p', 'muted', error.message)); }
}
function route() {
  const view = ['biblioteca', 'planos'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'explorar';
  for (const id of ['explorar', 'biblioteca', 'planos']) $(`#${id}`).hidden = id !== view;
  document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('active', a.hash === `#${view}`));
  if (view === 'biblioteca') library();
  if ($('#player').open) closePlayer();
}
function resumeKey() { return `elearn-position:${session?.user?.id || 'demo'}:${current.id}`; }
function openPlayer(course) {
  current = course; position = 0;
  try { const saved = Number(localStorage.getItem(resumeKey())); if (Number.isInteger(saved) && saved >= 0 && saved < course.slides.length) position = saved; } catch { /* Storage can be disabled. */ }
  $('#player-course-title').textContent = course.title; $('#demo-badge').hidden = !course.demo; $('#course-actions').hidden = !!course.demo;
  $('#assessment-panel').hidden = true; $('#assessment-panel').replaceChildren();
  $('.player-body').classList.toggle('outline-hidden', matchMedia('(max-width:760px)').matches);
  $('#player').showModal(); renderSlide();
}
function openDemo(id) { const demo = demos.find(x => x.id === id); if (demo) openPlayer({ ...demo, demo: true }); }
async function openCourse(id) {
  notify('Abrindo seu curso…'); const result = await api(`/api/learning?courseId=${encodeURIComponent(id)}`);
  const slides = result.modules.length ? buildSlides(result.course, result.plan, result.modules) :
    typeof result.course.content === 'object' && result.course.content?.modules ? buildSlides(result.course, result.course.content, result.course.content.modules) : legacySlides(result.course);
  openPlayer({ ...result.course, slides, demo: false });
}
function poster(laboratory = false) {
  const wrapper = el('div', laboratory ? 'practice-lab' : 'poster-example');
  const canvas = el('div', 'poster-canvas'); const image = el('img'); image.src = './practice-background.svg'; image.alt = 'Composição de formas verdes e um círculo laranja para praticar camadas';
  const title = el('span', 'poster-title', 'ATELIER'); const subtitle = el('span', 'poster-subtitle', 'IDEIAS QUE GANHAM FORMA.'); canvas.append(image, title, subtitle); wrapper.append(canvas);
  if (!laboratory) { wrapper.append(el('p', 'media-credit', 'Exemplo original E-Learn · fundo e título separados. Na próxima etapa você verá a ferramenta real em uso.')); return wrapper; }
  const panel = el('div', 'lab-panel'); panel.append(el('strong', '', 'Laboratório de camadas'), el('p', 'media-credit', 'Simulação didática independente do Photoshop.'));
  for (const [label, element] of [['Título', title], ['Imagem de fundo', image]]) { const b = el('button', 'layer-toggle', `◉ ${label}`); b.setAttribute('aria-pressed', 'true'); b.onclick = () => { const visible = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(visible)); element.style.visibility = visible ? 'visible' : 'hidden'; b.textContent = `${visible ? '◉' : '○'} ${label}`; }; panel.append(b); }
  const label = el('label', '', 'Opacidade do título'); const slider = el('input'); slider.type = 'range'; slider.min = '0'; slider.max = '100'; slider.value = '100'; slider.setAttribute('aria-label', 'Opacidade do título'); const output = el('output', '', '100%'); slider.oninput = () => { title.style.opacity = String(Number(slider.value) / 100); output.textContent = `${slider.value}%`; }; label.append(slider, output); panel.append(label);
  const move = el('button', 'button outline', 'Mover título ↓'); let moved = false; move.onclick = () => { moved = !moved; title.style.top = moved ? '38%' : '12%'; move.textContent = moved ? 'Voltar título ↑' : 'Mover título ↓'; }; panel.append(move); wrapper.append(panel); return wrapper;
}
function renderSlide() {
  const slide = current.slides[position]; const node = $('#slide'); node.replaceChildren();
  node.append(el('div', 'slide-kicker', `${slide.phase || 'EXPLICAR'} · ${slide.module}${slide.lesson ? ` · ${slide.lesson}` : ''}`), el('h2', '', slide.title));
  if (position === 0) {
    const pending = current.slides.filter(s => s.kind === 'media-pending').length;
    const videos = current.slides.filter(s => s.video).length;
    if (videos || pending) node.append(el('p', 'media-credit', `${videos} demonstração(ões) em vídeo selecionada(s) para este curso. ${pending ? `${pending} técnica(s) ainda com vídeo pendente de validação; a cobertura audiovisual é parcial.` : 'Confira a fonte e o idioma em cada vídeo.'}`));
  }
  if (slide.objective) node.append(el('p', 'slide-objective', slide.objective));
  const content = el('div', slide.kind === 'practice' ? 'practice-box' : ''); (slide.paragraphs || []).forEach(p => content.append(el('p', '', p))); node.append(content);
  if (slide.items?.length) {
    const list = el('ul', slide.kind === 'self-check' ? 'practice-checklist' : '');
    slide.items.forEach((value, i) => { const li = el('li');
      if (slide.kind === 'self-check') { const label = el('label'), input = el('input'); input.type = 'checkbox'; input.setAttribute('aria-label', value); label.append(input, document.createTextNode(value)); li.append(label); }
      else li.textContent = value; list.append(li);
    }); node.append(list);
    if (slide.kind === 'self-check') node.append(el('p', 'media-credit', 'Esta autoavaliação ajuda a praticar; marcar itens não concede nota nem certificado.'));
  }
  if (slide.precautions?.length) { const box = el('div', 'precautions'); box.append(el('h3', '', 'Antes de começar')); slide.precautions.forEach(value => box.append(el('p', '', value))); node.append(box); }
  if (slide.stepNumber) node.append(el('p', 'step-number', `${slide.stepNumber} de ${slide.totalSteps} passos · Observe a mudança antes de seguir.`));
  if (slide.mistakes?.length) { const box = el('div', 'practice-box'); box.append(el('h3', '', 'Se não saiu como esperado')); slide.mistakes.forEach(value => box.append(el('p', '', value))); node.append(box); }
  if (slide.kind === 'poster' || slide.kind === 'lab') node.append(poster(slide.kind === 'lab'));
  if (slide.video) {
    // Sources are curated by us; generated course text never controls an iframe URL.
    const box = el('div', 'video-box'); const iframe = el('iframe'); iframe.src = slide.video.embed; iframe.title = slide.video.title; iframe.allow = 'fullscreen; picture-in-picture'; iframe.referrerPolicy = 'strict-origin-when-cross-origin'; iframe.setAttribute('allowfullscreen', ''); box.append(iframe); node.append(box, el('p', 'media-credit', slide.video.credit));
    const link = el('a', 'resource-link', 'Abrir demonstração na fonte ↗'); link.href = slide.video.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; node.append(link);
    const chapters = el('ul', 'video-chapters'); slide.video.chapters.forEach(chapter => chapters.append(el('li', '', chapter))); node.append(chapters);
  }
  if (slide.download) { const a = el('a', 'resource-link', '↓ Baixar fundo de prática (SVG)'); a.href = slide.download; a.download = 'elearn-fundo-pratica.svg'; node.append(a); }
  $('#slide-count').textContent = `${String(position + 1).padStart(2, '0')} / ${current.slides.length} telas`;
  $('#progress-fill').style.width = `${(position + 1) / current.slides.length * 100}%`;
  $('#prev').disabled = position === 0; $('#next').textContent = position === current.slides.length - 1 ? 'Concluir →' : 'Próximo →';
  const outline = $('#outline'); outline.replaceChildren(); let lastModule, lastLesson, moduleGroup, lessonGroup;
  current.slides.forEach((s, index) => {
    if (s.module !== lastModule) {
      moduleGroup = el('details', 'outline-module'); moduleGroup.open = s.module === slide.module;
      moduleGroup.append(el('summary', '', s.module)); outline.append(moduleGroup);
      lastModule = s.module; lastLesson = null; lessonGroup = null;
    }
    if (s.lesson && s.lesson !== lastLesson) {
      lessonGroup = el('details', 'outline-lesson'); lessonGroup.open = s.module === slide.module && s.lesson === slide.lesson;
      lessonGroup.append(el('summary', '', s.lesson)); moduleGroup.append(lessonGroup); lastLesson = s.lesson;
    }
    const b = el('button', index === position ? 'active' : '', s.title); if (index === position) b.setAttribute('aria-current', 'step');
    b.onclick = () => { position = index; renderSlide(); if (matchMedia('(max-width:760px)').matches) $('.player-body').classList.add('outline-hidden'); }; (s.lesson ? lessonGroup : moduleGroup).append(b);
  });
  try { localStorage.setItem(resumeKey(), String(position)); } catch { /* Best effort only, never grants rights. */ }
  $('.stage-area').scrollTop = 0;
}
function closePlayer() { $('#slide').querySelectorAll('iframe').forEach(n => n.remove()); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('#player').close(); }
$('#prev').onclick = () => { if (position) { position--; renderSlide(); } };
$('#next').onclick = () => { if (position < current.slides.length - 1) { position++; renderSlide(); } else { closePlayer(); notify(current.demo ? 'Prática concluída. Continue explorando ou crie seu curso.' : 'Apresentação concluída. Você pode fazer a avaliação ao reabrir o curso.'); } };
$('#close-player').onclick = closePlayer; $('#player').addEventListener('cancel', closePlayer); $('#player-brand').onclick = closePlayer;
$('#toggle-outline').onclick = () => $('.player-body').classList.toggle('outline-hidden');
$('#full-screen').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else $('#player').requestFullscreen?.().catch(() => notify('A tela cheia não está disponível neste navegador.')); };
document.addEventListener('keydown', event => { if (!$('#player').open || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.closest('iframe')) return; if (event.key === 'ArrowRight') $('#next').click(); if (event.key === 'ArrowLeft') $('#prev').click(); });

async function buy(product, courseId) {
  const key = `${product}:${courseId || ''}`; if (!attempts.has(key)) attempts.set(key, crypto.randomUUID());
  notify('Preparando seu pagamento de teste…');
  const result = await api('/api/create-checkout-session', { product, requestId: attempts.get(key), ...(courseId ? { courseId } : {}) });
  const url = new URL(result.url); if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Checkout inválido.'); location.assign(url.href);
}
async function createDialog() {
  $('#create-dialog').showModal(); $('#create-form .form-status').textContent = ''; $('#balance').textContent = 'Consultando seu saldo…';
  try { const rights = await api('/api/billing-entitlements'); $('#balance').textContent = `${rights.courseCredits} crédito(s) avulso(s) · ${rights.plus.length ? 'Plus ativo' : 'sem Plus ativo'}.`; } catch (error) { $('#balance').textContent = error.message; }
}
async function runGeneration(jobId, button) {
  if (processing) { notify('Já há uma geração em andamento nesta aba.'); return; }
  processing = true; const panel = el('div', 'generation-progress'); panel.append(el('strong', '', 'Seu curso está ganhando forma.')); const message = el('p', '', 'Planejando as próximas etapas…'); const progress = el('progress'); progress.max = 100; progress.value = 0; const pause = el('button', 'text-button', 'Continuar depois'); panel.append(message, progress, pause); $('#jobs').prepend(panel); let paused = false; pause.onclick = () => { paused = true; message.textContent = 'A etapa atual será salva. Retome pela biblioteca quando quiser.'; pause.disabled = true; }; if (button) button.disabled = true;
  try {
    // Each request performs at most one existing generation step. No automatic purchases.
    for (let count = 0; count < 30 && !paused; count++) {
      let result;
      try { result = await api('/api/process-generation', { jobId, retry: true }); }
      catch (error) { message.textContent = `${error.message} A etapa pode ter sido salva. Use Retomar para consultar o estado.`; return; }
      message.textContent = result.currentStep || 'Preparando seu curso…'; progress.value = result.totalModules ? result.completedModules / result.totalModules * 100 : 0;
      if (result.status === 'completed') { notify('Seu curso está pronto. Boa descoberta!'); await library(); return; }
      if (result.busy) { message.textContent = 'Uma etapa ainda está em processamento. Retome em alguns instantes.'; return; }
    }
  } finally { processing = false; if (button) button.disabled = false; }
}
$('#create-form').onsubmit = async event => {
  event.preventDefault(); const form = event.currentTarget, status = form.querySelector('.form-status'), submit = form.querySelector('[type=submit]'); submit.disabled = true; status.textContent = '';
  try { const data = Object.fromEntries(new FormData(form)); data.modules = Number(data.modules); const result = await api('/api/start-generation', data); $('#create-dialog').close(); location.hash = 'biblioteca'; await library(); await runGeneration(result.jobId); }
  catch (error) { status.textContent = error.status === 402 ? 'Você precisa de um crédito ou vaga Plus. Escolha um plano para continuar.' : error.message; if (error.status === 402) { const a = el('a', 'text-button', 'Ver planos →'); a.href = '#planos'; a.onclick = () => $('#create-dialog').close(); status.append(a); } }
  finally { submit.disabled = false; }
};
$('#account').onclick = async () => { if (!session) return authDialog(); try { await fetch(`${authURL}/logout`, { method: 'POST', headers: { apikey: publicKey, Authorization: `Bearer ${session.access_token}` } }); } catch { /* Clear this browser session regardless. */ } saveSession(null); closePlayer(); route(); notify('Você saiu desta conta de teste.'); };
$('#signup').onclick = () => { authMode = authMode === 'login' ? 'signup' : 'login'; $('#auth-title').textContent = authMode === 'signup' ? 'Seu espaço para aprender.' : 'Bom ter você por aqui.'; $('#auth-form [type=submit]').textContent = authMode === 'signup' ? 'Criar conta de teste →' : 'Entrar →'; $('#signup').textContent = authMode === 'signup' ? 'Já tenho uma conta' : 'Ainda não tenho conta'; $('#auth-form .form-status').textContent = ''; };
$('#auth-form').onsubmit = async event => {
  event.preventDefault(); const form = event.currentTarget, b = form.querySelector('[type=submit]'), status = form.querySelector('.form-status'); b.disabled = true; status.textContent = '';
  try { const r = await fetch(`${authURL}/${authMode === 'signup' ? 'signup' : 'token?grant_type=password'}`, { method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) }); const value = await r.json(); if (!r.ok) throw new Error('Não foi possível entrar. Confira os dados e a confirmação de e-mail.');
    if (!value.access_token) { status.textContent = 'Confira seu e-mail para confirmar a conta de teste e depois entre.'; return; }
    saveSession(value); $('#auth-dialog').close(); form.reset(); const action = pendingAction; pendingAction = null; if (action) await action(); else if (location.hash === '#biblioteca') await library(); else notify('Conta de teste conectada.');
  } catch (error) { status.textContent = error.message; } finally { b.disabled = false; }
};
$('#assessment').onclick = () => guard(async () => {
  const button = $('#assessment'); button.disabled = true; const panel = $('#assessment-panel'); panel.hidden = false; panel.replaceChildren(el('p', 'muted', 'Preparando sua avaliação com o conteúdo deste curso…'));
  try { const test = await api('/api/generate-test', { courseId: current.id, numberOfQuestions: 5 }); const form = el('form'); form.append(el('h3', '', 'Hora de colocar em prática.')); test.questions.forEach(q => { const fieldset = el('fieldset'); fieldset.append(el('legend', '', q.question)); q.options.forEach((option, i) => { const label = el('label'); const radio = el('input'); radio.type = 'radio'; radio.name = String(q.id); radio.value = String(i); radio.required = true; label.append(radio, document.createTextNode(option)); fieldset.append(label); }); form.append(fieldset); });
    const submit = el('button', 'button dark', 'Conferir minhas respostas →'); submit.type = 'submit'; const result = el('p', 'muted'); result.setAttribute('role', 'status'); form.append(submit, result); form.onsubmit = async event => { event.preventDefault(); submit.disabled = true; try { const answers = [...new FormData(form)].map(([id, answer]) => ({ id: Number(id), answer: Number(answer) })); const response = await api('/api/submit-test', { courseId: current.id, testId: test.testId, answers }); result.textContent = `${response.score}% de acertos. ${response.passed ? 'Você foi aprovado!' : 'Reveja as aulas e tente novamente.'}`; } catch (error) { result.textContent = error.message; } finally { submit.disabled = false; } }; panel.replaceChildren(form); panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) { panel.replaceChildren(el('p', 'muted', error.message)); } finally { button.disabled = false; }
});
$('#certificate').onclick = () => guard(async () => { await api('/api/certificate-access', { courseId: current.id }); notify('Acesso autorizado. A emissão do documento ainda está em preparação neste preview.'); });
$('#buy-certificate').onclick = () => guard(() => buy('certificate', current.id));
document.querySelectorAll('[data-create]').forEach(button => button.onclick = () => guard(createDialog));
document.querySelectorAll('[data-buy]').forEach(button => button.onclick = () => guard(() => buy(button.dataset.buy)));
document.querySelectorAll('[data-close]').forEach(button => button.onclick = () => button.closest('dialog').close());
document.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => { selectedCategory = button.dataset.filter; document.querySelectorAll('[data-filter]').forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); }); renderCatalog(); });
$('#search').oninput = renderCatalog; $('#hero-demo').onclick = () => openDemo('photoshop'); $('#how-demo').onclick = () => openDemo('photoshop'); window.addEventListener('hashchange', route);
// These public QA excerpts contain only newly generated educational examples, never account data.
try {
  const response = await fetch('./practical-previews.json');
  if (response.ok) for (const sample of await response.json()) {
    if (!['barista', 'floricultura'].includes(sample.id)) continue;
    demos.push({ id: sample.id, category: 'pratica', cover: sample.id, categoryLabel: 'APRENDA FAZENDO',
      title: sample.course.title, description: sample.course.description, label: 'Prática e demonstração real', icon: sample.id === 'barista' ? '◡' : '✿',
      slides: buildSlides(sample.course, sample.plan, sample.modules) });
  }
} catch { /* The core library and existing demonstrations remain available. */ }
renderCatalog(); route();
const demoParams = new URLSearchParams(location.search);
if (demos.some(demo => demo.id === demoParams.get('demo'))) {
  openDemo(demoParams.get('demo'));
  const requested = current.slides.findIndex(slide => slide.id === demoParams.get('step'));
  if (requested >= 0) { position = requested; renderSlide(); }
}
const checkout = new URLSearchParams(location.search).get('checkout');
if (checkout) { history.replaceState(null, '', `${location.pathname}#biblioteca`); route(); notify(checkout === 'success' ? 'O pagamento foi enviado. Seu acesso aparece após a confirmação segura do Stripe.' : 'Pagamento cancelado. Você pode continuar quando quiser.'); }

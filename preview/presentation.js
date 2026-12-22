const strings = value => Array.isArray(value) ? value.filter(x => typeof x === 'string' && x.trim()) : [];
const text = value => typeof value === 'string' ? value : '';
export const photoshopVideo = { title: 'Veja a ferramenta em uso',
  embed: 'https://video.tv.adobe.com/v/14645/?autoplay=false&captions=eng&hidetitle=true&speedcontrol=on',
  url: 'https://www.adobe.com/learn/photoshop/web/graphic-design-basics',
  credit: 'Demonstração externa oficial da Adobe · áudio em inglês. Controles e legendas dependem do player Adobe.',
  chapters: ['00:18 · Abrir uma imagem', '00:42 · Criar e nomear uma camada', '01:23 · Desenhar e preencher uma seleção', '02:34 · Mistura e opacidade', '02:58 · Inserir e reordenar imagens'] };

export function buildSlides(course, plan, modules) {
  const slides = [{ id: 'intro', module: 'Comece aqui', title: course.title || plan?.title || 'Seu curso',
    paragraphs: [text(course.description || plan?.description), text(plan?.objective)].filter(Boolean), kind: 'intro' }];
  if (!Array.isArray(modules)) modules = [];
  modules.forEach((module, mi) => {
    const section = `Módulo ${mi + 1} · ${text(module.title)}`;
    slides.push({ id: `m${mi}`, module: section, title: text(module.title), paragraphs: [text(module.summary)].filter(Boolean), kind: 'intro' });
    (Array.isArray(module.lessons) ? module.lessons : []).forEach((lesson, li) => {
      const paragraphs = strings(lesson.content);
      // Preserve every paragraph, with a small reading unit on each screen.
      for (let pi = 0; pi < paragraphs.length; pi += 2) slides.push({
        id: `m${mi}-l${li}-p${pi}`, module: section, title: text(lesson.title),
        objective: text(lesson.objective), paragraphs: paragraphs.slice(pi, pi + 2), kind: 'lesson'
      });
      if (strings(lesson.example).length) slides.push({ id: `m${mi}-l${li}-example`, module: section,
        title: `Na prática: ${text(lesson.title)}`, paragraphs: strings(lesson.example), kind: 'practice' });
      const visual = lesson.visualExample;
      if (visual?.enabled) {
        const parts = [...(visual.annotations || []), ...(visual.steps || []), ...(visual.dialogue || [])]
          .map(x => [x.label || x.speaker, x.description || x.text].filter(Boolean).join(' — '));
        for (const column of visual.columns || []) parts.push([column.title, ...strings(column.items)].join(' · '));
        slides.push({ id: `m${mi}-l${li}-visual`, module: section, title: text(visual.title || lesson.title),
          paragraphs: [text(visual.description), ...parts].filter(Boolean), kind: 'practice' });
      }
      if (/photoshop/i.test(course.title) && /camad|layers/i.test(lesson.title)) slides.push({
        id: `m${mi}-l${li}-video`, module: section, title: photoshopVideo.title, kind: 'video', video: photoshopVideo,
        paragraphs: ['Acompanhe uma composição real no Photoshop e repita os passos usando os arquivos da Adobe.'] });
    });
  });
  if (text(plan?.nextSteps)) slides.push({ id: 'next-steps', module: 'Seu próximo passo', title: 'Agora é com você.', paragraphs: [plan.nextSteps], kind: 'practice' });
  return slides;
}

// Old HTML courses are read as inert text. Never mount generated HTML in the page.
export function legacySlides(course, document) {
  const parsed = new DOMParser().parseFromString(typeof course.content === 'string' ? course.content : '', 'text/html');
  parsed.querySelectorAll('script,style,iframe,object,embed,svg').forEach(node => node.remove());
  let title = course.title, section = 'Seu curso', index = 0, paragraphs = [];
  const slides = [];
  const flush = () => { if (paragraphs.length) slides.push({ id: `legacy-${index++}`, module: section, title,
    paragraphs: paragraphs.splice(0), kind: 'lesson' }); };
  parsed.querySelectorAll('h2,h3,h4,h5,h6,p,li').forEach(node => {
    const value = node.textContent.trim(); if (!value) return;
    if (/^H/.test(node.tagName)) { flush(); title = value; if (node.tagName === 'H3') section = value; }
    else { paragraphs.push(value); if (paragraphs.length === 2) flush(); }
  });
  flush();
  return slides.length ? slides : [{ id: 'legacy-unavailable', module: 'Seu curso', title: course.title,
    paragraphs: ['Este curso não possui módulos de apresentação disponíveis. Seu conteúdo original foi preservado.'], kind: 'lesson' }];
}

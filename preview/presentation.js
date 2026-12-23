import { demonstrationFor } from './media-catalog.js';
export { photoshopVideo } from './media-catalog.js';
const strings = value => Array.isArray(value) ? value.filter(x => typeof x === 'string' && x.trim()) : [];
const text = value => typeof value === 'string' ? value : '';

export function buildSlides(course, plan, modules) {
  const slides = [{ id: 'intro', module: 'Comece aqui', title: course.title || plan?.title || 'Seu curso',
    paragraphs: [text(course.description || plan?.description), text(plan?.objective)].filter(Boolean), kind: 'intro' }];
  if (!Array.isArray(modules)) modules = [];
  modules.forEach((module, mi) => {
    const section = `Módulo ${mi + 1} · ${text(module.title)}`;
    slides.push({ id: `m${mi}`, module: section, title: text(module.title), paragraphs: [text(module.summary)].filter(Boolean), kind: 'intro' });
    (Array.isArray(module.lessons) ? module.lessons : []).forEach((lesson, li) => {
      const lessonStart = slides.length;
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
      const practical = lesson.practical;
      const video = demonstrationFor(course, lesson, plan);
      if (video) [video, ...(video.companions || [])].forEach((clip, vi) => slides.push({
        id: `m${mi}-l${li}-video${vi ? `-${vi + 1}` : ''}`, module: section, title: clip.title, kind: 'video', phase: 'VER FAZER',
        video: clip, paragraphs: [clip.scope], precautions: strings(clip.precautions)
      }));
      else if (practical?.videoNeed === 'required') slides.push({
        id: `m${mi}-l${li}-video-pending`, module: section, title: 'Demonstração em vídeo em revisão', kind: 'media-pending', phase: 'VER FAZER',
        paragraphs: [`Ação a demonstrar: ${practical.demonstrationQuery}`, 'Ainda não há um vídeo verificado para esta técnica no catálogo. Esta etapa não equivale a uma demonstração concluída. Use os passos escritos como apoio; aguarde a demonstração antes de executar técnicas que exijam supervisão.'] });
      if (practical) {
        slides.push({ id: `m${mi}-l${li}-prepare`, module: section, title: 'Prepare a sua prática.', kind: 'practice', phase: 'PRATICAR',
          paragraphs: [practical.scenario], items: strings(practical.materials), precautions: strings(practical.precautions) });
        (practical.steps || []).forEach((step, si) => slides.push({ id: `m${mi}-l${li}-step${si}`, module: section,
          title: `Passo ${si + 1} · ${step.action}`, kind: 'action', phase: 'PRATICAR', paragraphs: [step.observation],
          stepNumber: si + 1, totalSteps: practical.steps.length, result: practical.expectedResult }));
        slides.push({ id: `m${mi}-l${li}-check`, module: section, title: 'Faça, compare e ajuste.', kind: 'self-check', phase: 'CONFERIR',
          paragraphs: [practical.exercise, `Resultado esperado: ${practical.expectedResult}`], items: strings(practical.selfCheck), mistakes: strings(practical.commonMistakes) });
      }
      slides.slice(lessonStart).forEach(slide => { slide.lesson = text(lesson.title); });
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

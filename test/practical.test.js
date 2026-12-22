import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePractical, renderPractical } from '../lib/practical-learning.js';
import { buildPlanningPrompt, buildModulePrompt, moduleSchema } from '../lib/course-engine.js';
import { buildSlides } from '../preview/presentation.js';
import { demonstrationFor } from '../preview/media-catalog.js';
const practice = topic => ({ scenario: `Resolver um caso de ${topic}`, materials: ['Material de prática'],
  steps: [{ action: 'Preparar os materiais', observation: 'Materiais organizados' }, { action: 'Executar o movimento', observation: 'Peça na posição correta' }, { action: 'Conferir o resultado', observation: 'Resultado comparável ao exemplo' }],
  expectedResult: 'Resultado concreto', commonMistakes: ['Erro um e correção', 'Erro dois e correção'], exercise: 'Repita com uma variação',
  selfCheck: ['Critério um', 'Critério dois'], precautions: ['Cuidado com o equipamento'], demonstrationKind: 'physical', videoNeed: 'required', demonstrationQuery: topic });
test('all generated lessons require observable practice and reject superficial or unsafe completion', () => {
  assert.ok(moduleSchema.properties.lessons.items.required.includes('practical'));
  assert.equal(validatePractical(practice('barista')).steps.length, 3);
  assert.equal(validatePractical(practice('floricultura')).selfCheck.length, 2);
  for (const change of [{ steps: [] }, { steps: [{ action: 'Faça', observation: '' }] }, { selfCheck: [] }, { expectedResult: '' }, { videoNeed: 'not-needed' }]) assert.throws(() => validatePractical({ ...practice('tema'), ...change }));
  const plan = { objective: 'Aprender', audience: [], modules: [{ title: 'Módulo', lessons: [{ title: 'Aula', objective: 'Executar' }, { title: 'Aula 2', objective: 'Executar' }, { title: 'Aula 3', objective: 'Executar' }] }] };
  for (const topic of ['Barista', 'Floricultura', 'Matemática']) {
    const planning = buildPlanningPrompt({ topic, level: 'iniciante', moduleCount: 4 });
    const module = buildModulePrompt({ topic, level: 'iniciante', plan, modulePlan: plan.modules[0], moduleIndex: 0 });
    assert.doesNotMatch(planning + module, /Não crie exercícios|Não crie atividades|Não crie uma seção de prática guiada/);
    assert.match(module, /explicar, demonstrar, praticar, conferir/);
  }
});
test('demonstration matching requires subject AND technique, and cannot embed a model supplied URL', () => {
  const milk = { title: 'Vaporizar leite', practical: practice('texturizar leite') };
  assert.equal(demonstrationFor({ title: 'Barista iniciante' }, milk).resourceId, 'coffee-milk');
  assert.equal(demonstrationFor({ title: 'Floricultura' }, { title: 'Montar buquê em espiral', practical: practice('buquê') }).resourceId, 'flowers-bouquet');
  assert.equal(demonstrationFor({ title: 'Fotografia' }, milk), null);
  assert.equal(demonstrationFor({ title: 'Floricultura' }, { title: 'Precificar uma entrega', practical: practice('calcular margem') }), null);
  const modules = [{ title: 'Prática', summary: 'Resumo', lessons: [{ title: 'Moldar uma peça', content: ['Explicação'], example: ['Exemplo resolvido'], practical: { ...practice('cerâmica'), url: 'https://untrusted.invalid/video' } }] }];
  const slides = buildSlides({ title: 'Cerâmica' }, {}, modules);
  assert.equal(slides.filter(s => s.kind === 'action').length, 3);
  assert.equal(slides.filter(s => s.kind === 'self-check').length, 1);
  assert.equal(slides.filter(s => s.kind === 'media-pending').length, 1);
  assert.ok(!slides.some(s => s.video));
  const escape = value => String(value).replaceAll('<', '&lt;');
  const html = renderPractical({ ...practice('Tema'), scenario: '<script>test</script>' }, escape);
  assert.doesNotMatch(html, /<script>/); assert.match(html, /Resultado esperado/);
});

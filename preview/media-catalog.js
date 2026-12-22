// Only reviewed sources can become playable demonstrations. Model output never supplies iframe URLs.
export const photoshopVideo = { title: 'Veja a ferramenta em uso',
  embed: 'https://video.tv.adobe.com/v/14645/?autoplay=false&captions=eng&hidetitle=true&speedcontrol=on',
  url: 'https://www.adobe.com/learn/photoshop/web/graphic-design-basics',
  credit: 'Adobe · demonstração externa · inglês. Legendas e controles dependem do provedor.',
  scope: 'Mostra camadas, seleção, opacidade e organização em uma composição real no Photoshop.',
  chapters: ['00:18 · Abrir uma imagem', '00:42 · Criar e nomear uma camada', '01:23 · Desenhar e preencher uma seleção', '02:34 · Mistura e opacidade', '02:58 · Inserir e reordenar imagens'] };
export const demonstrations = [
  { id: 'photoshop-layers', domains: ['photoshop'], actions: ['camada', 'layer', 'opacidade'], checkedAt: '2026-12-22', video: photoshopVideo },
  { id: 'coffee-extraction', domains: ['barista', 'cafe', 'espresso', 'cappuccino'], actions: ['extracao', 'extrair', 'espresso de referencia', 'ajuste de moagem'], checkedAt: '2026-12-22', video: {
    title: 'Veja uma extração de espresso', embed: 'https://www.youtube-nocookie.com/embed/tEDSKIKcFT4', url: 'https://www.youtube.com/watch?v=tEDSKIKcFT4',
    credit: 'Breville USA · Leo Schmidt · demonstração externa em equipamento específico · inglês.',
    scope: 'Mostra o preparo e o ajuste da extração. A receita de referência deve ser adaptada ao café, ao cesto e ao manual da máquina.',
    chapters: ['Observe a preparação antes de extrair.', 'Compare dose, moagem e resultado na xícara.', 'Registre sua receita e mude uma variável por tentativa.'] } },
  { id: 'coffee-tamping', domains: ['barista', 'cafe', 'espresso', 'cappuccino'], actions: ['compact', 'tamp', 'distribui', 'nivelar', 'dosagem'], checkedAt: '2026-12-22', video: {
    title: 'Veja a distribuição e compactação do café', embed: 'https://www.youtube-nocookie.com/embed/G0xkaIPA0DM', url: 'https://www.youtube.com/watch?v=G0xkaIPA0DM',
    credit: 'Breville USA · demonstração externa em equipamento específico · inglês.',
    scope: 'Mostra preparação e compactação no porta-filtro. Ajuste dose e acessórios ao manual da sua máquina.',
    chapters: ['Observe o nivelamento do café no cesto.', 'Compare a posição do compactador antes e depois.', 'O acessório de aparar mostrado é específico do fabricante.'] } },
  { id: 'coffee-milk', domains: ['barista', 'cafe', 'espresso', 'cappuccino', 'leite'], actions: ['vaporiz', 'textur', 'microespuma', 'microfoam', 'leite', 'latte'], checkedAt: '2026-12-22', video: {
    title: 'Veja como texturizar o leite', embed: 'https://www.youtube-nocookie.com/embed/5pmykBgastY', url: 'https://www.youtube.com/watch?v=5pmykBgastY',
    credit: 'Breville USA · demonstração externa de vaporização manual · inglês.',
    scope: 'Mostra posição da lança e textura do leite. Vapor e peças quentes causam queimaduras: siga o manual do equipamento.',
    chapters: ['Observe a posição da ponta da lança.', 'Compare a entrada de ar com a circulação do leite.', 'Confira a textura e a limpeza ao terminar.'] } },
  { id: 'flowers-conditioning', domains: ['floricultura', 'floral', 'flores', 'buque', 'arranjo'], actions: ['hidrata', 'condicion', 'preparacao inicial', 'preparar flores', 'corte das hastes', 'limpeza das hastes'], checkedAt: '2026-12-22', video: {
    title: 'Veja um exemplo de preparação com rosas', embed: 'https://www.youtube-nocookie.com/embed/VmFkuZ0mnO0', url: 'https://www.youtube.com/watch?v=VmFkuZ0mnO0',
    credit: 'Kays Flower School · demonstração externa de preparação de rosas · inglês.',
    scope: 'Exemplo específico com rosas: observe o manuseio e a preparação. Outras espécies podem exigir cuidados diferentes; produtos de conservação devem seguir o rótulo.',
    chapters: ['Observe como as rosas são preparadas na bancada.', 'Compare as folhas e a parte da haste que ficará na água.', 'Use o exemplo como referência para rosas, sem generalizar tratamentos para todas as espécies.'] } },
  { id: 'flowers-bouquet', domains: ['floricultura', 'floral', 'flores', 'buque', 'arranjo'], actions: ['buque', 'espiral', 'hand-tied', 'amarr'], checkedAt: '2026-12-22', video: {
    title: 'Veja a montagem de um buquê em espiral', embed: 'https://player.vimeo.com/video/518210359?h=301d1973bb', url: 'https://www.floraldesigninstitute.com/blogs/flower-school-video-library/hand-tied-bouequet-tutorial',
    credit: 'Floral Design Institute · Leanne Kesler · demonstração externa · inglês.',
    scope: 'Mostra preparação, inclinação das hastes, rotação e amarração de um buquê manual. Não cobre todos os tipos de arranjo.',
    chapters: ['Confira os materiais preparados antes de começar.', 'Observe a inclinação constante das hastes e a rotação.', 'Veja a amarração e o acabamento; pratique com poucas hastes.'] } }
];
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function demonstrationFor(course, lesson, plan) {
  const topic = normalize([course.title, course.description, plan?.title, plan?.objective].filter(Boolean).join(' '));
  const action = normalize([lesson.title, lesson.practical?.demonstrationQuery].filter(Boolean).join(' '));
  const match = demonstrations.find(resource => resource.domains.some(term => topic.includes(term)) && resource.actions.some(term => action.includes(term)));
  return match ? { ...match.video, resourceId: match.id, checkedAt: match.checkedAt } : null;
}

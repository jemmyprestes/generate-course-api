// Only reviewed sources can become playable demonstrations. Model output never supplies iframe URLs.
export const photoshopVideo = { title: 'Veja a ferramenta em uso',
  embed: 'https://video.tv.adobe.com/v/14645/?autoplay=false&captions=eng&hidetitle=true&speedcontrol=on',
  url: 'https://www.adobe.com/learn/photoshop/web/graphic-design-basics',
  credit: 'Adobe · demonstração externa · inglês. Legendas e controles dependem do provedor.',
  scope: 'Mostra camadas, seleção, opacidade e organização em uma composição real no Photoshop.',
  chapters: ['00:18 · Abrir uma imagem', '00:42 · Criar e nomear uma camada', '01:23 · Desenhar e preencher uma seleção', '02:34 · Mistura e opacidade', '02:58 · Inserir e reordenar imagens'] };
const flowerCut = {
  title: 'Veja a posição das mãos e o corte da haste',
  embed: 'https://www.youtube-nocookie.com/embed/r-sn3fqoVLo?start=384&end=439',
  url: 'https://www.youtube.com/watch?v=r-sn3fqoVLo&t=384s',
  credit: 'Ana Cecy Machuca · demonstração externa com rosas · espanhol · trecho 06:24–07:19.',
  scope: 'Observe o alinhamento, a posição dos dedos, o corte com tesoura de poda e a colocação em água. O trecho não ensina transporte ou armazenamento de ferramentas.',
  precautions: ['Use uma tesoura floral adequada à haste, mantendo a outra mão fora da trajetória da lâmina. Transporte a ferramenta fechada e guarde-a protegida.'],
  chapters: ['06:24 · Preparar a base para um corte novo.', '06:56 · Alinhar sem reduzir todas as hastes ao mesmo tamanho.', '07:01 · Cortar e colocar em água.']
};
const flowerCleaning = {
  title: 'Veja a limpeza do recipiente e da bancada',
  embed: 'https://www.youtube-nocookie.com/embed/oFHGAgSqLYc?start=60&end=99',
  url: 'https://www.youtube.com/watch?v=oFHGAgSqLYc&t=60s',
  credit: 'FloraLife · Christy Carter · demonstração comercial externa · inglês · trecho 01:00–01:39.',
  scope: 'Mostra aplicação, escovação e secagem de um balde e limpeza de ferramentas/bancada. O produto mostrado é específico do fabricante; dispensa de enxágue não vale para outros produtos.',
  precautions: ['Nunca misture produtos de limpeza, especialmente lixívia/cloro com vinagre ou outros ácidos. Siga o rótulo, a ventilação e a proteção indicados para o produto que você usa.'],
  chapters: ['01:02 · Aplicar conforme o rótulo do produto.', '01:12 · Escovar o interior e o exterior do recipiente.', '01:28 · Secar e limpar ferramentas e superfície.']
};
export const demonstrations = [
  { id: 'coffee-station', domains: ['barista', 'cafe', 'espresso', 'cappuccino'], actions: ['organizacao da estacao', 'limpeza segura', 'preparacao da estacao'], checkedAt: '2026-12-23', video: {
    title: 'Veja a preparação da estação e dos acessórios',
    embed: 'https://www.youtube-nocookie.com/embed/8Lg_jRIgX6I?start=52&end=116',
    url: 'https://www.breville.com/en-au/my-products/producthub/bes875/first-time-setup/complete-unboxing-and-setup',
    credit: 'Breville AU · demonstração externa em Barista Express · inglês · trecho 00:52–01:56.',
    scope: 'Mostra acessórios, organização, lavagem/secagem, tanque e montagem antes de ligar. A disposição da sua estação depende do equipamento e do manual.',
    precautions: ['Mantenha a bancada firme e seca e o cabo afastado de água e bordas. Vapor, grupo e porta-filtro podem queimar; não desmonte componentes quentes ou sob pressão.'],
    chapters: ['00:58 · Guardar acessórios em local definido.', '01:07 · Lavar e secar as peças antes de usar.', '01:25 · Montar o tanque antes de ligar.'],
    companions: [{
      title: 'Veja a limpeza da lança de vapor', embed: 'https://www.youtube-nocookie.com/embed/qzONnMd4rsU?start=6&end=20',
      url: 'https://www.youtube.com/watch?v=qzONnMd4rsU&t=6s',
      credit: 'Breville USA · demonstração externa · inglês · trecho 00:06–00:20.',
      scope: 'Mostra limpeza com pano apropriado e purga dirigida à bandeja. Não execute desmontagem da ponta com a máquina quente.',
      precautions: ['Use o ponto de pega isolado e mantenha mãos e rosto fora do jato. Siga o manual da sua máquina.'],
      chapters: ['00:06 · Limpar a lança com pano apropriado.', '00:11 · Direcionar à bandeja antes de purgar.'] }]
  } },
  { id: 'flowers-workbench', domains: ['floricultura', 'floral', 'flores', 'buque', 'arranjo'], actions: ['organizacao da bancada', 'uso seguro da tesoura', 'bancada floral'], checkedAt: '2026-12-23', video: {
    ...flowerCleaning, companions: [flowerCut]
  } },
  { id: 'flowers-quality', domains: ['floricultura', 'floral', 'flores', 'buque', 'arranjo'], actions: ['reconhecimento de qualidade', 'haste viavel', 'haste murcha', 'haste deteriorada', 'triagem de flores'], checkedAt: '2026-12-23', video: {
    title: 'Compare as rosas e separe o material danificado',
    embed: 'https://www.youtube-nocookie.com/embed/r-sn3fqoVLo?start=439&end=558',
    url: 'https://www.youtube.com/watch?v=r-sn3fqoVLo&t=439s',
    credit: 'Ana Cecy Machuca · demonstração externa com rosas · espanhol · trecho 07:19–09:18.',
    scope: 'Mostra manchas, pétalas externas danificadas, manuseio e separação de uma rosa inadequada. Sinais visíveis não identificam por si só o agente causador de uma doença.',
    chapters: ['07:20 · Observar pétalas e manchas sem apertar a flor.', '07:40 · Retirar apenas partes externas danificadas.', '08:17 · Separar o material que não será aproveitado.']
  } },
  { id: 'flowers-stems', domains: ['floricultura', 'floral', 'flores', 'buque', 'arranjo'], actions: ['padronizacao de hastes', 'retirada de excessos', 'zona de pegada'], checkedAt: '2026-12-23', video: {
    title: 'Veja a retirada de folhas e o alinhamento das hastes',
    embed: 'https://www.youtube-nocookie.com/embed/r-sn3fqoVLo?start=348&end=439',
    url: 'https://www.youtube.com/watch?v=r-sn3fqoVLo&t=348s',
    credit: 'Ana Cecy Machuca · demonstração externa com rosas · espanhol · trecho 05:48–07:19.',
    scope: 'Mostra retirada seletiva de folhas, preservação da parte útil, alinhamento e corte. O trecho selecionado não exige uso de faca para iniciantes.',
    precautions: flowerCut.precautions,
    chapters: ['05:57 · Preservar folhas que poderão entrar no desenho.', '06:08 · Limpar a região da haste que será manuseada.', '06:56 · Alinhar, cortar e colocar na água.']
  } },
  { id: 'flowers-care', domains: ['floricultura', 'floral', 'flores', 'buque', 'arranjo'], actions: ['conservacao e rotina', 'renovacao correta da agua', 'limpeza do recipiente'], checkedAt: '2026-12-23', video: {
    ...flowerCleaning, companions: [flowerCut]
  } },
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

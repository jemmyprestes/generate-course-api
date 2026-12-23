export const practicalSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    scenario: { type: 'string' }, materials: { type: 'array', items: { type: 'string' } },
    steps: { type: 'array', items: { type: 'object', additionalProperties: false, properties: {
      action: { type: 'string' }, observation: { type: 'string' }
    }, required: ['action', 'observation'] } },
    expectedResult: { type: 'string' }, commonMistakes: { type: 'array', items: { type: 'string' } },
    exercise: { type: 'string' }, selfCheck: { type: 'array', items: { type: 'string' } },
    precautions: { type: 'array', items: { type: 'string' } },
    demonstrationKind: { type: 'string', enum: ['physical', 'software', 'worked-example', 'conversation'] },
    videoNeed: { type: 'string', enum: ['required', 'helpful', 'not-needed'] },
    demonstrationQuery: { type: 'string' }
  }, required: ['scenario', 'materials', 'steps', 'expectedResult', 'commonMistakes', 'exercise', 'selfCheck', 'precautions', 'demonstrationKind', 'videoNeed', 'demonstrationQuery']
};

export const practicalPrompt = `
PADRÃO OBRIGATÓRIO PARA QUALQUER TEMA: explicar, demonstrar, praticar, conferir.
Cada aula contém practical, além de content, example e visualExample.
practical.scenario: um caso específico com ponto de partida e objetivo observável.
materials: materiais/equipamentos ou dados de exemplo necessários. Para temas abstratos,
use um problema trabalhado com dados fictícios ou um diálogo completo.
steps: de 3 a 6 objetos {action, observation}. action diz exatamente o que fazer;
observation descreve a mudança concreta que o aluno observa depois dessa ação.
expectedResult: como reconhecer a execução correta, com critérios ligados ao caso.
commonMistakes: pelo menos 2 erros específicos e como corrigi-los.
exercise: uma variação realizável pelo aluno, sem depender de serviços pagos não informados.
selfCheck: pelo menos 2 critérios que permitem conferir a execução. Não concedem certificado.
precautions: cuidados concretos quando houver calor, lâminas, alergênicos ou outros riscos;
adapte ao manual do equipamento e não substitua formação/licença exigida por lei.
demonstrationKind: physical, software, worked-example ou conversation.
videoNeed: required para técnica manual ou uso de software cuja execução precisa ser vista;
helpful quando um exemplo visual ajuda; not-needed quando um cálculo ou caso escrito basta.
demonstrationQuery: frase específica sobre a ação que deve ser mostrada, SEM URL.
NUNCA invente um vídeo, link, autor, disponibilidade ou alegue que um vídeo já foi produzido.
Vídeos são selecionados de fontes verificadas por outra etapa; uma explicação narrada
não substitui imagens da técnica sendo executada.
Mantenha a prática adaptada ao objetivo de CADA aula: não repita um exemplo genérico.
Escreva de 2 a 4 parágrafos claros por aula; aprofunde por exemplos e passos, não por volume.
`;

const nonempty = value => typeof value === 'string' && value.trim().length > 0;
export function validatePractical(practical) {
  if (!practical || !nonempty(practical.scenario) || !nonempty(practical.expectedResult) ||
      !nonempty(practical.exercise) || !nonempty(practical.demonstrationQuery)) throw new Error('Prática incompleta');
  for (const [field, minimum] of [['materials', 1], ['commonMistakes', 2], ['selfCheck', 2], ['precautions', 0]]) {
    if (!Array.isArray(practical[field]) || practical[field].length < minimum || !practical[field].every(nonempty)) throw new Error(`Prática inválida: ${field}`);
  }
  if (!Array.isArray(practical.steps) || practical.steps.length < 3 || practical.steps.length > 6 ||
      !practical.steps.every(step => nonempty(step.action) && nonempty(step.observation))) throw new Error('Prática sem passos observáveis');
  if (!['physical', 'software', 'worked-example', 'conversation'].includes(practical.demonstrationKind) ||
      !['required', 'helpful', 'not-needed'].includes(practical.videoNeed)) throw new Error('Tipo de demonstração inválido');
  if (['physical', 'software'].includes(practical.demonstrationKind) && practical.videoNeed !== 'required') throw new Error('Técnica prática exige demonstração');
  return practical;
}

export function renderPractical(practical, escape) {
  if (!practical) return '';
  const list = values => `<ul>${values.map(value => `<li>${escape(value)}</li>`).join('')}</ul>`;
  return `<section class="guided-practice"><h6>Demonstração e prática</h6><p>${escape(practical.scenario)}</p>
    <h6>Prepare</h6>${list(practical.materials)}
    <ol>${practical.steps.map(step => `<li>${escape(step.action)} — Observe: ${escape(step.observation)}</li>`).join('')}</ol>
    <p>Resultado esperado: ${escape(practical.expectedResult)}</p>
    <h6>Erros e correções</h6>${list(practical.commonMistakes)}
    <p>Sua prática: ${escape(practical.exercise)}</p><h6>Confira</h6>${list(practical.selfCheck)}
    ${practical.precautions.length ? `<h6>Cuidados</h6>${list(practical.precautions)}` : ''}</section>`;
}

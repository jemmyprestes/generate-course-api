# E-Learn: integração de pagamentos em teste

## Banco isolado provisionado em 21/12/2026

A criação de branch foi recusada: a organização está no plano Free e branching exige Pro ou superior. A confirmação de custo horário não altera o plano. Não houve upgrade nem criação de branch paga.

Alternativa gratuita cotada pela API em US$0/mês e criada na mesma organização: projeto `e-learn-stripe-sandbox`, referência `pklhpxbdnxlomctnvikm`, região `eu-west-1`, ativo. URL: `https://pklhpxbdnxlomctnvikm.supabase.co`.

Aplicadas somente nesse novo projeto: `elearn_sandbox_baseline`, `billing_sandbox` e `activate_sandbox_billing`. O arquivo `supabase/sandbox-baseline.sql` reproduz tabelas, constraints, índices, funções e políticas do esquema inspecionado sem copiar dados. Os grants de navegador foram limitados: leitura de cursos/avaliações/certificados/trabalhos, CRUD de perfil/progresso com RLS, sem escrita de conteúdo, gabaritos ou direitos. A service role executa geração e cobrança.

Verificação transacional remota passou: geração sem saldo recusada; confirmação repetida não duplica crédito; geração debita uma vez; retoma reutiliza trabalho; crédito consumido não é reutilizado. Fixtures de usuário/pedido/trabalho revertidas com ROLLBACK. Confirmado que authenticated não pode executar a RPC de cobrança nem inserir pedidos.

Pendente a chave de servidor do novo projeto em `SUPABASE_SERVICE_ROLE_KEY`, escopo Preview e branch `feat/stripe-sandbox`. A ferramenta Supabase disponível expõe apenas chaves publicáveis; não retornou chave de servidor. Configurar a nova `SUPABASE_URL` em conjunto com a chave antes de ativar flags/redeploy. As credenciais de produção não devem ser reutilizadas. O webhook Stripe e teste financeiro ponta a ponta continuam pendentes.

## Catálogo de teste recriado por autorização do proprietário em 21/12/2026

Os produtos foram criados na conta acessível `acct_1UQloREpFF19h8oC`, com `livemode=false`. O catálogo do servidor passa a usar estes preços; os IDs antigos de outra conta ficam apenas no histórico abaixo.

| Produto | Valor | Price ID atual |
|---|---|---|
| Curso avulso | €6,99 | `price_1Up8gFEpFF19h8oCENABYe8G` |
| Certificado | €3,99 | `price_1Up8gIEpFF19h8oCq6jNIpxr` |
| Plus | €14,99/mês | `price_1Up8gOEpFF19h8oCoPkwXs90` |

Somente testes, sem cobrança real nem ativação de Stripe Tax. A chave de API do Preview e o webhook precisam pertencer a esta mesma conta. Continuam pendentes o banco isolado, migração e validação ponta a ponta. Não reaproveitar a chave da outra conta.

## Verificação de acessos e esquema em 21 de dezembro de 2026

- Vercel liberada: projeto `generate-course-api` acessível. Preview do commit `655e3287ba214e0472b6aeee345a309bf3da63b4` READY; consulta autenticada a `/api/billing-entitlements` chegou à aplicação e retornou 503 por sandbox desativada, conforme esperado.
- Variáveis conferidas sem ler segredos: `STRIPE_SECRET_KEY` somente em production; `STRIPE_WEBHOOK_SECRET` e flags de billing ausentes. Supabase e OpenAI têm configuração em preview; não substituir por recursos de produção para ativar os testes.
- Supabase correto acessível: `e-learn-platform`, referência `ahidybjdimuasejnyzyg`, ativo. Esquema e assinaturas das RPCs inspecionados somente para leitura. A coluna `courses.content` é jsonb e a rotina de finalização admite string ou objeto. Avaliações agora aceitam ambos, usando apenas conteúdo persistido do curso autenticado. O processador atual continua salvando HTML como string JSON.
- **11 testes locais passaram**, incluindo regressão de avaliação para strings e objetos JSON, rejeição de conteúdo vazio/inválido e descarte do conteúdo fornecido pelo navegador. `git diff --check` passou.
- Nenhuma branch Supabase existente foi encontrada. A solicitação de criação de `stripe-sandbox` exigiu confirmação interativa e expirou; nenhuma criação foi confirmada. Não foram aplicadas migrações no banco remoto.
- Stripe conectado em teste à conta `acct_1UQloREpFF19h8oC`, mas a listagem retorna zero preços. A captura do proprietário mostra os três produtos em outro contexto ainda não confirmado pela conexão. Não recriar produtos nem alterar os Price IDs antes de identificar a conta/sandbox correspondente.
- Ainda pendentes: autorização do catálogo Stripe correto; ambiente Supabase isolado aprovado; migrações e variáveis de preview; webhook de teste; integração dos scripts Webflow e compra ponta a ponta. Produção sem alterações.

## Revalidação em 14 de dezembro de 2026

- PR #1 continua aberto em rascunho na branch `feat/stripe-sandbox`; `main` permanece na base original. A implementação existente foi reaproveitada e revisada.
- Corrigido Checkout para `allowed_payment_method_types[0]=card`, conforme o contrato Endive atual; API fixada em `2026-11-18.endive`. Identificador de integração estável por pedido mantém os mesmos parâmetros em reenvios idempotentes. [Referência Stripe](https://docs.stripe.com/api/checkout/sessions/create).
- O limite de 1 MB agora também se aplica ao corpo recebido como Buffer, além do stream original do webhook.
- **10 testes locais passaram**, incluindo os seis anteriores e quatro novos: os três produtos e metadados; rejeição de preços incompatíveis/certificados de outra conta; preservação da RPC de geração com cobrança desativada e erro 402 quando ativada; limite e integridade dos bytes do webhook. Migração testada em PostgreSQL via PGlite; `git diff --check` passou.
- A conexão Vercel atual lista a equipe, mas retorna projetos vazios; consulta de variáveis do projeto conhecido retorna 404 e listagem de deploys retorna **403: sem permissão**. Não há CLI Vercel disponível como alternativa. A configuração atual das variáveis não pôde ser reconfirmada. Nenhum segredo foi lido.
- Stripe, Supabase e Webflow foram encontrados no catálogo de integrações, mas ainda não estão conectados nesta sessão. É necessário esse acesso para conferir os preços reais, aplicar a migração num banco isolado e ligar os botões existentes.
- Variáveis necessárias no preview: `STRIPE_SECRET_KEY` de sandbox, `STRIPE_WEBHOOK_SECRET` do endpoint de teste, `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` de uma branch isolada, além de `OPENAI_API_KEY` para testar geração. Só ativar `BILLING_SANDBOX=true` e `BILLING_ENFORCED=true` depois da migração e inspeção do esquema remoto.
- Não foi executada compra ponta a ponta nem aplicada migração remota. Produção permanece sem alterações. O sucesso de um build/preview não comprova integração de pagamentos.

## Histórico confirmado em 5 de novembro de 2026

Implementação em branch de teste e [PR #1 em rascunho](https://github.com/jemmyprestes/generate-course-api/pull/1). A Vercel criou um preview com estado READY. **Pagamentos não ativados, não publicados em produção e ainda sem teste financeiro ponta a ponta.**

- Repositório conferido: `jemmyprestes/generate-course-api`, base `3f208c97f79a57ee2b6d8151ec6346efe1e48454`.
- GitHub conectado com permissão de escrita.
- Vercel conectada: projeto real `generate-course-api` (`prj_n0x6zn7mLjDosjrYuBxtxM1ydREj`), equipe `jemmy's projects`. `project-hfc6r.vercel.app` é um domínio desse projeto, não seu nome. Foi localizado na listagem geral após as consultas pelo nome antigo retornarem 404.
- Metadados confirmados naquela data: `STRIPE_SECRET_KEY` restrita ao alvo production; `STRIPE_WEBHOOK_SECRET` ausente. As variáveis Supabase e OpenAI também abrangiam preview; não se confirmou que apontavam para recursos isolados de teste e não foram alteradas. Estado atual depende de acesso.
- Preview da implementação: `https://generate-course-pt69b8r67-jemmy-s-projects.vercel.app`, commit `f2479690e1fecc05c1faf06f05e0b30094bde4b3`, estado READY. As consultas autenticadas a suas rotas foram negadas com 403 na leitura da proteção de acesso. Necessário autorizar o projeto/equipe na conexão Vercel para executar verificações remotas.
- Supabase, Webflow e Stripe sem ferramentas autenticadas disponíveis nesta sessão.
- Não foram lidos valores de variáveis secretas.

## Produtos e regras

| Produto | Valor | Stripe price | Direito |
|---|---|---|---|
| Curso | €6,99 | price_1UQoxWEq0YRW8F2tWak663rl | Um novo trabalho de geração |
| Certificado | €3,99 | price_1UQp1qEq0YRW8F2tMILTky6u | Certificado do curso do próprio utilizador, após aprovação |
| Plus | €14,99 por mês | price_1UQp8BEq0YRW8F2tcILJ0Z55 | Cinco novos cursos por ciclo mensal efetivamente pago; certificados incluídos enquanto ativo |

Limites não acumulam. Retomar o mesmo trabalho não consome outro crédito. Cursos anteriores não são apagados ao terminar o Plus. O servidor verifica moeda, montante, periodicidade, quantidade e modo de teste; os IDs fornecidos ainda precisam ser conferidos na conta Stripe/sandbox correta. Não substituí preços nem criei produtos.

O saldo Plus só se renova com uma fatura paga e usa a data de fim da linha da fatura. Estados pendentes, inadimplentes ou cancelados não concedem acesso Plus. Um crédito avulso disponível é utilizado quando não há quota Plus disponível. Não há troca automática de plano, cobrança por excesso ou compra automática.

## Execução preparada

- `/api/create-checkout-session`: sessão Supabase validada pelo servidor; catálogo fechado; pedido persistido antes do Stripe; chave de idempotência vinculada ao pedido. `userId`, preços ou valores enviados pelo navegador não controlam a compra.
- `/api/stripe-webhook`: corpo original, assinatura HMAC SHA-256, tolerância de cinco minutos, verificação constante de assinatura, limite de 1 MB. Consulta o objeto atual no Stripe antes de conceder direitos.
- Direitos de compras e eventos são registrados na mesma transação PostgreSQL. Reenvios não geram créditos adicionais; a chave única do pedido impede duplicação mesmo com eventos diferentes.
- Novas tabelas com RLS e sem privilégios de navegador; funções de cobrança executáveis apenas pela service role. O endpoint de direitos sempre usa a identidade autenticada.
- `/api/start-generation` passa pelo wrapper transacional quando `BILLING_ENFORCED=true`; sem saldo, a criação do trabalho é revertida. O gatilho diferido impede inserir trabalhos diretamente para contornar o wrapper.
- O processador existente e seu mecanismo de retoma são preservados; a rota antiga `/api/generate` fica fechada durante a ativação do teste.
- Máximo de duas vezes o número de etapas previstas por trabalho em chamadas de IA; no máximo 26 para 12 módulos. Cada chamada iniciada consome uma tentativa, inclusive em falha. Três tentativas de geração de avaliação por curso.
- Avaliações de teste usam conteúdo persistido, vinculam gabarito ao curso e à conta, e conferem esse vínculo ao corrigir. A ativação retira escritas diretas do navegador em resultados e acesso aos gabaritos.
- `/api/certificate-access` verifica propriedade, pagamento/Plus e aprovação vinculada. É uma autorização de acesso; não emite um PDF nem substitui um emissor que esteja no Webflow.
- `webflow/billing-client.js` é um adaptador preparado para o cliente Supabase existente. Ainda não inserido no site por falta de acesso aos scripts e elementos reais.

O retorno `checkout=success` serve apenas para informar a interface. Não libera direitos. A interface deve consultar o estado autenticado e mostrar pagamento em confirmação até o webhook terminar.

## Comparação e margem inicial

Consulta em 05/11/2026:

- [Coursebox Creator](https://www.coursebox.ai/pricing): cerca de dez cursos/mês, créditos de IA e certificados incluídos. O preço monetário é dinâmico e não apareceu no conteúdo consultado; não foi presumido.
- [Mini Course Generator](https://minicoursegenerator.com/pricing/): Plus com 1.000 créditos IA/mês; Pro com 3.000 e certificados. Não equivale diretamente a um número de cursos E-Learn.
- [Documentação oficial OpenAI: GPT-5.6 Luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna), modelo já usado pelo motor: US$0,20 por milhão de tokens de entrada e US$1,20 de saída para contexto curto. Não alterado nesta integração.
- [Stripe França](https://stripe.com/en-FR/pricing): referência pública de 1,5% + €0,25 para cartões EEE padrão; Billing de 0,7%. O contrato e país da conta podem diferir.

Decisão comercial inicial: cinco cursos por ciclo pago, com certificados incluídos. O utilizador delegou a escolha de um limite rentável e confirmou a inclusão do certificado.

Um curso de 12 módulos tem teto nominal de 151 mil tokens de saída (7 mil de plano + 12 × 12 mil), antes de tentativas adicionais e avaliações. A proteção de tentativas limita o número de chamadas, mas não é um teto contabilístico em euros. Custos reais dependem também da entrada, do raciocínio, dos reenvios e do câmbio.

Cenário de planeamento, **não lucro comprovado**: reservar €0,60 de IA por curso = €3 por assinante que usa todos os cinco cursos. Com as taxas Stripe de referência acima, sobram aproximadamente €11,41 dos €14,99 antes de IVA, hospedagem, suporte, reembolsos e aquisição de clientes. Se a reserva subir para €1/curso, sobram €9,41 antes desses custos. Medir o consumo real e a qualidade em sandbox antes de anunciar margens ou ativar produção.

## Verificação realizada

Testes locais usam PostgreSQL via PGlite com um esquema representativo dos contratos encontrados nas APIs. Cobrem assinaturas, alteração de bytes, expiração, isolamento entre contas, catálogo, idempotência, confirmação de pagamento, assinatura com fatura não paga, transações, saldo avulso, retoma, quota, certificados, privilégios e limite de tentativas.

Esses testes não comprovam compatibilidade com o esquema remoto nem a disponibilidade da conta Stripe. A verificação real ainda exige acesso.

## Trabalho pendente que depende de acesso

1. Autorizar acesso ao preview protegido do projeto/equipe na conexão Vercel. Disponibilizar uma chave Stripe comprovadamente sandbox no preview isolado; a chave existente está configurada apenas para production. Não foi copiada nem exposta.
2. Inspecionar o esquema real e as permissões no Supabase, em especial assinaturas das RPCs, `courses.content`, tipos UUID, resultados de avaliação e emissão de certificados. Criar branch de desenvolvimento e aplicar a migração nela; não no banco em produção.
3. Conferir os três preços na sandbox Stripe; criar o endpoint de eventos de teste e disponibilizar `STRIPE_WEBHOOK_SECRET` no ambiente de preview sem imprimir o valor. Ouvir checkout concluído/pago, alterações de assinatura e faturas pagas/falhadas. Usar eventos snapshot compatíveis com `2026-11-18.endive`.
4. Conferir os scripts e botões reais no Webflow; integrar o adaptador e todos os emissores/downloads de certificados. O endpoint de autorização sozinho não protege um certificado inteiramente gerado no navegador.
5. Aplicar `supabase/activate-sandbox.sql` na branch de teste e ativar as duas flags apenas no preview ligado a esse banco. Simular compras dos três produtos, reenvios simultâneos, renovação/falha/cancelamento, mudança de conta, geração sem pagamento, retoma e aprovação/certificado.
6. Antes de produção: acrescentar política e tratamento de reembolsos/disputas, validade dos certificados após cancelamento, faturação fiscal e mecanismo de cancelamento da assinatura. A implementação atual não revoga automaticamente compras reembolsadas e não deve receber pagamentos reais.

Não há credenciais em arquivos. O código recusa ambiente Vercel de produção e chaves live. Produção requer uma alteração deliberada posterior, após revisão e testes completos.

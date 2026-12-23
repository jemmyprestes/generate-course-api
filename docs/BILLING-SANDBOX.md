# E-Learn: pagamentos em teste

Estado verificado em 21/12/2026. Branch `feat/stripe-sandbox`, [PR #1 em rascunho](https://github.com/jemmyprestes/generate-course-api/pull/1). Nenhum merge, publicação Webflow ou deploy de produção realizado.

## Ambientes e configuração

Preview protegido: https://generate-course-api-git-feat-stripe-sandbox-jemmy-s-projects.vercel.app

Supabase isolado: `e-learn-stripe-sandbox`, referência `[projeto de teste]`, região `eu-west-1`. Criado como projeto Free, cotado em US$0/mês, após branching exigir plano Pro. Nenhum upgrade ou branch paga criado. Banco original `[projeto original]` inspecionado sem modificar produção ou copiar dados.

Aplicadas apenas no novo banco: `elearn_sandbox_baseline`, `billing_sandbox`, `activate_sandbox_billing`. O baseline documenta contratos do esquema original. RLS e privilégios impedem escrita do navegador em direitos, cursos e gabaritos; funções de cobrança restritas à service role.

Vercel Preview da branch: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `BILLING_SANDBOX=true`, `BILLING_ENFORCED=true`. OpenAI usa a configuração existente de Preview. Variáveis de produção não substituídas; nenhum segredo no repositório.

Stripe conectado em sandbox: `[identificador omitido]`. O proprietário autorizou recriar os produtos na conta acessível; preços antigos pertenciam a outra conta.

| Produto | Valor | Price ID atual | Direito |
|---|---|---|---|
| Curso | €6,99 | `[identificador omitido]` | Um novo trabalho de geração |
| Certificado | €3,99 | `[identificador omitido]` | Curso próprio após aprovação vinculada |
| Plus | €14,99/mês | `[identificador omitido]` | Cinco cursos por ciclo pago; certificados enquanto ativo |

## Webhook e proteção

O proprietário autorizou um segredo Vercel de automação para receber entregas no preview protegido. Endpoint Stripe `[identificador omitido]`: alias estável + `/api/stripe-webhook`, com bypass no parâmetro exigido pela Vercel. O URL completo e o valor são confidenciais. Quem possui esse segredo pode acessar deployments protegidos do projeto: revogar ao encerrar os testes e atualizar/desativar o endpoint. O bypass não substitui assinatura Stripe nem autenticação da aplicação.

API snapshot `2026-11-18.endive`; eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`.

Checkout valida sessão Supabase, catálogo fixo e pedido idempotente. Webhook lê bytes originais sem ativar o parser lazy da Vercel, limita corpo a 1 MB, verifica assinatura e timestamp e consulta o estado atual do Stripe. Eventos e direitos persistem em transação; reenvios não duplicam créditos. O retorno `checkout=success` não concede direitos. Código recusa Vercel production e chaves live.

Geração sem saldo retorna 402. Retoma do mesmo trabalho não consome novo crédito. RPCs existentes preservadas, incluindo respostas vazias. Tentativas IA limitadas por trabalho; avaliações têm três tentativas por curso. Avaliações usam conteúdo persistido próprio, em HTML como string JSON ou objeto JSON. Certificado exige propriedade, pagamento/Plus e aprovação vinculada. `/api/certificate-access` autoriza, mas não emite PDF.

## Evidência

Doze testes locais passaram: contratos Stripe, catálogo, assinatura adulterada/expirada/ausente, bytes originais, limites, parser lazy, transações PostgreSQL via PGlite, idempotência, isolamento, quota, privilégios, retoma, conteúdo jsonb e resposta RPC 204 antes da IA. Comando: `node --test test/billing.test.js test/billing-regression.test.js`.

Testes reais no preview, com cartão fictício Stripe, sem cobrança real:

- Sem compra: zero créditos e geração 402.
- Curso: compra confirmada por webhook real concedeu um crédito. Criação do trabalho consumiu uma vez; repetição reutilizou o trabalho.
- Plus: compra ativou cinco cursos e certificados. Cancelamento retirou direitos por webhook. Assinatura de teste `[identificador omitido]` já cancelada.
- Certificado: compra confirmou direito; sem aprovação continuou 402; com avaliação aprovada vinculada retornou 200. Nesse teste o curso e o resultado aprovado eram fixtures, sem IA.
- Webhook sem assinatura retornou 400. Direitos conferidos pela API autenticada e banco isolado. Nenhum pagamento foi escrito manualmente no banco.
- Geração real: planejamento, quatro módulos e finalização concluídos; curso [identificador omitido] persistido com 116 mil caracteres. Avaliação de cinco questões gerada por IA usando esse conteúdo (HTTP 200), corrigida pelo servidor com 80% e aprovação. Certificado desse curso retornou 402 por não haver compra específica, mesmo após aprovação; compra do curso fixture não autoriza outro curso. Algumas conexões do cliente de teste caíram após o servidor persistir módulos; a retoma consultou o banco e avançou sem duplicação.

Evidência somente no banco de teste: usuário QA `[identificador omitido]`, trabalho `[identificador omitido]`, curso fixture `[identificador omitido]`. Fixtures transacionais anteriores revertidas.

## Pendente

1. Renovação e falha de cobrança reais verificadas em 22/12/2026, conforme evidência abaixo.
2. Integrar scripts, botões e emissor de certificados reais do Webflow em ambiente de teste. `webflow/billing-client.js` preparado, ainda não instalado. Página pública mantém planos antigos; não foi publicada com pagamentos de teste.
3. Antes de produção: reembolsos/disputas, cancelamento pelo cliente, obrigações fiscais e política dos certificados. Atualmente compras reembolsadas não são revogadas automaticamente.

Backend e webhook testados não significam site público pronto para vender. Produção depende dessas etapas e de revisão posterior.

## Renovação e falha verificadas em 22/12/2026

Clock de teste [identificador omitido]; assinatura [identificador omitido]. Criação paga concedeu até 21/01/2027. Avanço do clock produziu fatura paga de renovação e webhook estendeu até 21/02/2027. Cartão fictício 0341 na assinatura recusou o ciclo seguinte: Stripe e banco passaram para past_due, sem extensão de paid_until; billing_entitlements retirou Plus. Assinatura QA cancelada ao concluir. Nenhum valor real cobrado, nenhuma alteração fiscal de produção. Stripe Tax permanece etapa anterior ao lançamento real.

## Reconferência em 23/12/2026

17 testes locais passaram (12 cobrança/regressão, 2 leitor/propriedade e 3 ensino prático). A consulta ao Stripe reconfirmou Checkout de curso `[identificador omitido]` completo/pago, EUR 699, e certificado `[identificador omitido]` completo/pago, EUR 399; ambos livemode=false e consistentes com os pedidos persistidos.

As três assinaturas QA continuam canceladas no Stripe e no banco, incluindo a assinatura com clock de renovação/falha. Direitos atuais do usuário QA: zero créditos avulsos, nenhum Plus ativo, certificado comprado somente para o curso fixture. A função de certificado permite o curso próprio comprado/aprovado e recusa o curso real aprovado sem compra específica. Há 18 eventos persistidos e três gerações consumidas, sem concessão manual de pagamento.

Na versão Preview `14d349ef99d2c75cf0420771f555ffdebd557de9`, requisições remotas sem sessão para Checkout/certificado retornaram 401 e webhook sem assinatura retornou 400. A versão foi implantada com target Preview e estado READY.

Limite desta reconferência: nenhuma nova compra autenticada foi concluída em 23/12. A credencial temporária anterior da conta fictícia não está disponível nesta sessão; a revisão automática bloqueou sua redefinição por falta de autorização específica para alterar credencial. Solicitada autorização ao proprietário. Até a resposta, ficam preservadas as evidências das compras reais de teste anteriores; não se apresenta a reconferência como uma nova compra ponta a ponta. O PDF do certificado, o portal de cancelamento, reembolsos/disputas e a configuração fiscal continuam etapas de lançamento separadas.

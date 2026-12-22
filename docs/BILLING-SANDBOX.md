# E-Learn: pagamentos em teste

Estado verificado em 21/12/2026. Branch `feat/stripe-sandbox`, [PR #1 em rascunho](https://github.com/jemmyprestes/generate-course-api/pull/1). Nenhum merge, publicação Webflow ou deploy de produção realizado.

## Ambientes e configuração

Preview protegido: https://generate-course-api-git-feat-stripe-sandbox-jemmy-s-projects.vercel.app

Supabase isolado: `e-learn-stripe-sandbox`, referência `pklhpxbdnxlomctnvikm`, região `eu-west-1`. Criado como projeto Free, cotado em US$0/mês, após branching exigir plano Pro. Nenhum upgrade ou branch paga criado. Banco original `ahidybjdimuasejnyzyg` inspecionado sem modificar produção ou copiar dados.

Aplicadas apenas no novo banco: `elearn_sandbox_baseline`, `billing_sandbox`, `activate_sandbox_billing`. O baseline documenta contratos do esquema original. RLS e privilégios impedem escrita do navegador em direitos, cursos e gabaritos; funções de cobrança restritas à service role.

Vercel Preview da branch: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `BILLING_SANDBOX=true`, `BILLING_ENFORCED=true`. OpenAI usa a configuração existente de Preview. Variáveis de produção não substituídas; nenhum segredo no repositório.

Stripe conectado em sandbox: `acct_1UQloREpFF19h8oC`. O proprietário autorizou recriar os produtos na conta acessível; preços antigos pertenciam a outra conta.

| Produto | Valor | Price ID atual | Direito |
|---|---|---|---|
| Curso | €6,99 | `price_1Up8gFEpFF19h8oCENABYe8G` | Um novo trabalho de geração |
| Certificado | €3,99 | `price_1Up8gIEpFF19h8oCq6jNIpxr` | Curso próprio após aprovação vinculada |
| Plus | €14,99/mês | `price_1Up8gOEpFF19h8oCoPkwXs90` | Cinco cursos por ciclo pago; certificados enquanto ativo |

## Webhook e proteção

O proprietário autorizou um segredo Vercel de automação para receber entregas no preview protegido. Endpoint Stripe `we_1Up9dKEpFF19h8oC9OsMHSB2`: alias estável + `/api/stripe-webhook`, com bypass no parâmetro exigido pela Vercel. O URL completo e o valor são confidenciais. Quem possui esse segredo pode acessar deployments protegidos do projeto: revogar ao encerrar os testes e atualizar/desativar o endpoint. O bypass não substitui assinatura Stripe nem autenticação da aplicação.

API snapshot `2026-11-18.endive`; eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`.

Checkout valida sessão Supabase, catálogo fixo e pedido idempotente. Webhook lê bytes originais sem ativar o parser lazy da Vercel, limita corpo a 1 MB, verifica assinatura e timestamp e consulta o estado atual do Stripe. Eventos e direitos persistem em transação; reenvios não duplicam créditos. O retorno `checkout=success` não concede direitos. Código recusa Vercel production e chaves live.

Geração sem saldo retorna 402. Retoma do mesmo trabalho não consome novo crédito. RPCs existentes preservadas, incluindo respostas vazias. Tentativas IA limitadas por trabalho; avaliações têm três tentativas por curso. Avaliações usam conteúdo persistido próprio, em HTML como string JSON ou objeto JSON. Certificado exige propriedade, pagamento/Plus e aprovação vinculada. `/api/certificate-access` autoriza, mas não emite PDF.

## Evidência

Doze testes locais passaram: contratos Stripe, catálogo, assinatura adulterada/expirada/ausente, bytes originais, limites, parser lazy, transações PostgreSQL via PGlite, idempotência, isolamento, quota, privilégios, retoma, conteúdo jsonb e resposta RPC 204 antes da IA. Comando: `node --test test/billing.test.js test/billing-regression.test.js`.

Testes reais no preview, com cartão fictício Stripe, sem cobrança real:

- Sem compra: zero créditos e geração 402.
- Curso: compra confirmada por webhook real concedeu um crédito. Criação do trabalho consumiu uma vez; repetição reutilizou o trabalho.
- Plus: compra ativou cinco cursos e certificados. Cancelamento retirou direitos por webhook. Assinatura de teste `sub_1Up9mJEpFF19h8oCM86OLANQ` já cancelada.
- Certificado: compra confirmou direito; sem aprovação continuou 402; com avaliação aprovada vinculada retornou 200. Nesse teste o curso e o resultado aprovado eram fixtures, sem IA.
- Webhook sem assinatura retornou 400. Direitos conferidos pela API autenticada e banco isolado. Nenhum pagamento foi escrito manualmente no banco.
- Geração real: planejamento, quatro módulos e finalização concluídos; curso d4f6b9be-4700-4c82-9841-d1ca15d7c255 persistido com 116 mil caracteres. Avaliação de cinco questões gerada por IA usando esse conteúdo (HTTP 200), corrigida pelo servidor com 80% e aprovação. Certificado desse curso retornou 402 por não haver compra específica, mesmo após aprovação; compra do curso fixture não autoriza outro curso. Algumas conexões do cliente de teste caíram após o servidor persistir módulos; a retoma consultou o banco e avançou sem duplicação.

Evidência somente no banco de teste: usuário QA `eef37bf0-3598-476c-a6fc-1ee8f8d89900`, trabalho `33bb47f1-c38d-4ab6-8f93-26b4b23d6111`, curso fixture `97758985-7548-43b6-9aa4-a37b6ce72fd1`. Fixtures transacionais anteriores revertidas.

## Pendente

1. Renovação e falha de cobrança reais verificadas em 22/12/2026, conforme evidência abaixo.
2. Integrar scripts, botões e emissor de certificados reais do Webflow em ambiente de teste. `webflow/billing-client.js` preparado, ainda não instalado. Página pública mantém planos antigos; não foi publicada com pagamentos de teste.
3. Antes de produção: reembolsos/disputas, cancelamento pelo cliente, obrigações fiscais e política dos certificados. Atualmente compras reembolsadas não são revogadas automaticamente.

Backend e webhook testados não significam site público pronto para vender. Produção depende dessas etapas e de revisão posterior.

## Renovação e falha verificadas em 22/12/2026

Clock de teste clock_1UpAFhEpFF19h8oCMUDlUwv5; assinatura sub_1UpAGUEpFF19h8oCczOyQPFZ. Criação paga concedeu até 21/01/2027. Avanço do clock produziu fatura paga de renovação e webhook estendeu até 21/02/2027. Cartão fictício 0341 na assinatura recusou o ciclo seguinte: Stripe e banco passaram para past_due, sem extensão de paid_until; billing_entitlements retirou Plus. Assinatura QA cancelada ao concluir. Nenhum valor real cobrado, nenhuma alteração fiscal de produção. Stripe Tax permanece etapa anterior ao lançamento real.

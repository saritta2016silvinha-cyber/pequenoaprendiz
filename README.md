# Contratos 2027 · Espaço Pequeno Aprendiz

Sistema para preencher, enviar, assinar eletronicamente e acompanhar os contratos do reforço escolar.

## Páginas
- `/` painel (login, contratos, pagamentos, configurações)
- `/assinar?t=...` página pública de assinatura enviada ao responsável
- `/verificar?c=CODIGO` verificação pública de autenticidade (hash SHA-256 e QR code)

## Publicar no Vercel
1. Em vercel.com, clique em **Add New > Project** e importe este repositório do GitHub.
2. Framework Preset: **Other**. Deixe o comando de build e a pasta de saída em branco (site estático).
3. Clique em **Deploy**. Cada alteração enviada ao GitHub publica sozinha.

## Primeiro acesso
Abra o endereço do Vercel. Na primeira vez aparece "Primeiro acesso" para criar o usuário administrador.
Depois, em **Configurações**: informe o endereço do sistema, a chave da API do Asaas, o webhook e a senha de app do Gmail.

## Onde ficam os dados
Supabase, projeto `pequeno-aprendiz` (São Paulo). Tabelas: admins, contratos, assinaturas, parcelas, otp, eventos e config, todas com regras de acesso (RLS).
A chave publicável em `assets/common.js` é pública por natureza; os dados são protegidos por login e pelas regras do banco.
As chaves secretas (Asaas e Gmail) ficam só no banco, sem acesso pelo navegador.
A função de servidor está em `supabase/functions/api/index.ts` (já publicada no Supabase).

## Alterar o texto do contrato
O modelo fica em `assets/modelo.js`, gerado a partir do Word base. Para mudar o texto, gere um novo modelo a partir do Word atualizado.

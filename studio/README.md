# Configuração do Sanity Studio + Vercel (Blog da Reborn)

Este guia conecta a sua conta do **Sanity** ao site da Reborn na **Vercel** em ~5 minutos. Depois de configurado, qualquer aluno convidado por e-mail escreve e publica posts pelo navegador — e o site atualiza automaticamente em segundos.

---

## Passo 1 — Criar o projeto no Sanity (1 minuto)

1. Acesse [sanity.io/manage](https://www.sanity.io/manage) logado na sua conta.
2. Clique em **Create project** → dê o nome `Reborn Blog`.
3. Escolha o plano **Free** e crie o dataset `production` com visibilidade **Public** (necessário para o build estático ler posts publicados sem precisar de token secreto).
4. Copie o **Project ID** (um código curto de 8 letras/números, ex.: `ab12cd34`).

---

## Passo 2 — Subir o painel dos alunos (`*.sanity.studio`) (2 minutos)

No terminal, dentro da pasta `studio/`:

```bash
cd studio
cp .env.example .env
# Edite studio/.env e cole o seu SANITY_STUDIO_PROJECT_ID
npm install
npx sanity login
npm run deploy
```

Na primeira vez, o Sanity vai perguntar qual endereço você quer para o painel — por exemplo `reborn-blog` → o painel ficará disponível de graça em:
`https://reborn-blog.sanity.studio`

---

## Passo 3 — Convidar os alunos da Reborn por e-mail

1. No painel [sanity.io/manage](https://www.sanity.io/manage), abra o projeto **Reborn Blog**.
2. Vá em **Members → Invite members**.
3. Adicione os e-mails dos alunos da equipe (plano gratuito aceita até **20 integrantes**).
4. Cada aluno recebe o convite no e-mail, cria a senha e já pode entrar em `https://reborn-blog.sanity.studio`.
5. No menu **Autores da Equipe**, cadastre cada aluno (nome, foto, área e e-mail) para associar nos artigos.

---

## Passo 4 — Ligar na Vercel com publicação automática (2 minutos)

### 4.1 Variáveis de ambiente na Vercel
No painel da Vercel → projeto `reborniema` → **Settings → Environment Variables**, adicione:
- `SANITY_PROJECT_ID` = `<seu_project_id>`
- `SANITY_DATASET` = `production`

### 4.2 Criar um Deploy Hook na Vercel
1. Na Vercel, vá em **Settings → Git → Deploy Hooks**.
2. Crie um hook chamado `Sanity Publish` apontando para a branch principal (`main`).
3. Copie a URL gerada pela Vercel (`https://api.vercel.com/v1/integrations/deploy/...`).

### 4.3 Configurar o Webhook no Sanity
1. No painel [sanity.io/manage](https://www.sanity.io/manage) → **API → Webhooks → Create webhook**.
2. Preencha:
   - **Name:** `Atualizar site na Vercel`
   - **URL:** cole a URL do Deploy Hook da Vercel
   - **Dataset:** `production`
   - **Trigger on:** marque `Create`, `Update` e `Delete`
   - **Filter:** `_type == "post" || _type == "author"`
   - **HTTP method:** `POST`
3. Salve!

---

## Pronto! Como funciona no dia a dia?

1. Um aluno abre `https://reborn-blog.sanity.studio`, cria o post (com fotos, vídeos, blocos de código e links do Instagram) e clica em **Publish**.
2. O Sanity dispara o webhook → a Vercel roda `node scripts/build-blog.mjs` em poucos segundos.
3. O post aparece automaticamente:
   - Na prévia da **Home** (seção **Blog & Notícias**, 1 destaque + 3 cards);
   - Na página completa `/blog` com busca e filtros;
   - Na URL própria `/blog/<slug>` com preview para WhatsApp/Instagram e `sitemap.xml` atualizado.

> **Nota sobre posts iniciais:** enquanto não houver nenhum post publicado no Sanity (ou sem `SANITY_PROJECT_ID` configurado), o site exibe automaticamente os 5 artigos iniciais da Reborn em `scripts/data/blog-seed.mjs`. Assim que o primeiro post for publicado no Sanity, o blog passa a exibir 100% o conteúdo do Sanity.

# Framer

Marketplace de exposição e comercialização de obras de arte e peças artesanais produzidas por artistas e artesãos independentes.

## Sobre

O Framer é um sistema de comércio eletrônico voltado à comercialização de obras de arte e peças artesanais originais, desenvolvido como parte de um Trabalho de Conclusão de Curso.

O propósito da plataforma é ampliar a visibilidade de artistas independentes, facilitar a comercialização direta de suas produções e proporcionar um ambiente voltado à descoberta e aquisição de obras autorais.

Um dos principais diferenciais do Framer é a avaliação de evidências relacionadas à autoria e ao processo de produção de obras, com o objetivo de verificar se há elementos suficientes para sustentar que determinada produção não foi realizada com o uso de inteligência artificial generativa.

A avaliação não pretende identificar ou afirmar que uma obra foi gerada por inteligência artificial, mas sim analisar evidências que contribuam para sustentar sua origem humana. Com evidências insuficientes, o sistema não apresentará confirmação de que a obra não foi produzida por IA.

Para tal, a plataforma conta com recursos de documentação do processo criativo, permitindo que artistas apresentem registros de diferentes etapas de produção por meio de imagens, vídeos e esboços, que são analisados por revisores humanos no painel de moderação.

Além disso, como marketplace, o Framer oferece gerenciamento de perfis e portfólios, publicação e exclusão de obras, pesquisa e filtragem de catálogo, avaliação de obras (gostei / não gostei), sistema de seguidores, denúncias de obras ou usuários, carrinho de compras e fluxo de checkout simulado.

## Objetivos

### Objetivo geral

Desenvolver uma plataforma virtual especializada na comercialização de obras de arte e peças artesanais produzidas por artistas e artesãos independentes, incorporando mecanismos de avaliação de evidências que contribuam para sustentar que as obras não foram produzidas por inteligência artificial generativa.

### Objetivos específicos

- Implementar mecanismos de autenticação, recuperação de senha e gerenciamento de perfis de usuário (`comprador`, `artista`, `moderador` e `administrador`);
- Permitir o gerenciamento de perfis e portfólios de artistas, incluindo sistema de seguidores;
- Desenvolver um catálogo de obras com recursos de pesquisa, filtros e upload de mídias;
- Implementar funcionalidades de carrinho de compras e fluxo de checkout;
- Desenvolver mecanismos para registrar e documentar o processo criativo das obras (esboços, etapas em andamento e vídeos);
- Disponibilizar um painel de moderação para revisão de autoria com checklist, decisões motivadas e notificações, sem afirmar que uma obra foi produzida por IA;
- Permitir denúncias de obras e usuários com triagem e resolução pela moderação.

## Funcionalidades atuais

- **Autenticação e papéis de usuário (`/api/auth`, `/api/users`):**
  - Cadastro, login e recuperação/redefinição de senha (`forgot-password` / `reset-password`) com hash de senha (`bcryptjs`) e autenticação via JWT (`7d`).
  - Alternância de perfil entre `comprador` e `artista` com reemissão de token. Contas da equipe (`moderador` e `administrador`) não trocam de perfil.
  - O cadastro público recusa e-mails do domínio da empresa (`@framer.com`), reservados para a equipe.
- **Administração de moderadores (`AdminPage`, `/api/admin`):**
  - O administrador do sistema cria contas de moderador, sempre com o e-mail da empresa (`usuario@framer.com`; domínio configurável em `COMPANY_EMAIL_DOMAIN`).
  - Listagem dos moderadores e desativação/reativação de contas; um moderador desativado não consegue entrar e perde o acesso ao painel de moderação mesmo com um token ainda válido.
  - O primeiro administrador é criado pelo seed (`npm run db:seed`) a partir das variáveis `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`.
- **Vitrine e catálogo de obras (`HomePage`, `/api/artworks`):**
  - Listagem de obras com busca textual, filtro por categoria, faixa de preço máxima, filtro por processo criativo documentado e filtro por selo de autoria verificada (com fallback para dados mockados em `mockArtwork.ts` caso o servidor esteja offline).
  - Avaliação de obras com "gostei" / "não gostei" (`PUT` / `DELETE /api/artworks/:id/rating`) por contas autenticadas, uma avaliação por usuário e obra; clicar novamente remove a avaliação, e o artista não avalia as próprias obras.
  - Publicação de obras, edição, adição de etapas do processo criativo (`sketch`, `wip`, `video`) e exclusão restritas ao perfil `artista`.
  - Upload local de arquivos em `backend/uploads/` via Multer (imagens `JPG`, `PNG`, `WEBP`, `GIF` e vídeos `MP4`, `WEBM`, `MOV` com limite de 15 MB por arquivo), servidos em `/uploads`.
- **Moderação de autoria e notificações (`ModeratorPage`, `/api/moderation`):**
  - Visualização detalhada das etapas do processo criativo no `CreativeProcessModal` e no inspetor de submissões.
  - Fila de submissões com status `pending`, `approved`, `rejected` e `changes_requested`, checklist de revisão, motivos e observações do moderador.
  - Sino de notificações para moderadores (`ModeratorNotification`) com atualização periódica e marcação de leitura individual ou em lote.
- **Perfis públicos e rede social (`ProfilePage`, `/api/users`):**
  - Páginas de perfil via hash (`#/perfil/:id`) com nome, `@handle`, bio, contagem de seguidores/seguindo, portfólio de obras e edição do próprio perfil (`name` e `bio`).
  - Ações de seguir e deixar de seguir outros usuários.
- **Sistema de denúncias (`ReportModal`, `/api/reports`, `/api/moderation/reports`):**
  - Envio de denúncias contra obras ou usuários por contas autenticadas.
  - Fila dedicada no painel de moderação para análise e resolução (`resolved` ou `dismissed`) com nota de resolução.
- **Carrinho e checkout (Front-End):**
  - Carrinho isolado por usuário persistido no `localStorage` (`CartDrawer` e `cart.service.ts`).
  - Tela de checkout (`CheckoutPage`) com opções de Cartão de Crédito, Pix e Boleto Bancário em **modo simulado** no front-end.

## Tecnologias utilizadas

### Front-End
- React 19
- TypeScript
- Vite 8
- Bootstrap 5
- Lucide React
- CSS customizado

### Back-End
- Node.js
- Express (servidor principal da API REST em `src/server.ts`)
- NestJS (estrutura inicial presente em `src/main.ts` e `src/app.module.ts`, com `@nestjs/observe`)
- Prisma ORM (`@prisma/client`)
- Zod (validação de payloads)
- JSON Web Token (`jsonwebtoken`) e `bcryptjs`
- Multer (upload de imagens e vídeos)

### Banco de Dados e Infraestrutura
- PostgreSQL 16 (via Docker Compose em `backend/docker-compose.yml`)

### Qualidade e Testes
- Oxlint
- Prettier
- Jest + Supertest (configuração de testes no back-end)

## Arquitetura

O sistema está organizado em uma arquitetura cliente-servidor dividida em três camadas principais:

- **Front-End (`frontend/`):** SPA em React + TypeScript + Vite responsável pela interface da vitrine, autenticação, perfis, moderação, denúncias, carrinho e checkout simulado.
- **Back-End (`backend/`):** API REST em Node.js/Express (`src/server.ts`) com autenticação JWT, controle de acesso por papel (`comprador`, `artista`, `moderador`, `administrador`), validação com Zod, upload de arquivos estáticos (`/uploads`) e acesso ao banco via Prisma.
- **Banco de Dados:** PostgreSQL gerenciado com Prisma Migrate (`backend/prisma/migrations/`), contendo os modelos `User`, `Artwork`, `CreativeProcessStep`, `ModeratorNotification`, `Follow` e `Report`.

## Estrutura do projeto

```text
framer/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── admin.controller.ts
│   │   │   ├── artwork.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── moderation.controller.ts
│   │   │   ├── report.controller.ts
│   │   │   └── user.controller.ts
│   │   ├── lib/
│   │   │   ├── date-format.ts
│   │   │   ├── prisma.ts
│   │   │   ├── staff-accounts.ts
│   │   │   └── user-display.ts
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── role.middleware.ts
│   │   │   └── upload.middleware.ts
│   │   ├── routes/
│   │   │   ├── admin.routes.ts
│   │   │   ├── artwork.routes.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── moderation.routes.ts
│   │   │   ├── report.routes.ts
│   │   │   └── user.routes.ts
│   │   ├── schemas/
│   │   │   ├── artwork.schema.ts
│   │   │   ├── moderation.schema.ts
│   │   │   └── report.schema.ts
│   │   ├── app.controller.spec.ts
│   │   ├── app.controller.ts
│   │   ├── app.module.ts
│   │   ├── app.service.ts
│   │   ├── main.ts
│   │   └── server.ts
│   ├── test/
│   │   ├── app.e2e-spec.ts
│   │   └── jest-e2e.json
│   ├── uploads/
│   ├── docker-compose.yml
│   ├── jest.config.ts
│   ├── nest-cli.json
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   │   └── images/
│   │       └── banner.png
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── Banner/
│   │   │   ├── Button/
│   │   │   ├── SignUpForm/
│   │   │   ├── TextField/
│   │   │   ├── auth/
│   │   │   ├── home/
│   │   │   ├── moderation/
│   │   │   └── report/
│   │   ├── data/
│   │   │   ├── mockArtwork.ts
│   │   │   ├── mockModeration.ts
│   │   │   └── reportReasons.ts
│   │   ├── hooks/
│   │   │   └── useDocumentTitle.ts
│   │   ├── pages/
│   │   │   ├── AdminPage.tsx
│   │   │   ├── AuthPage.tsx
│   │   │   ├── CheckoutPage.tsx
│   │   │   ├── HomePage.tsx
│   │   │   ├── ModeratorPage.tsx
│   │   │   └── ProfilePage.tsx
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── artwork.service.ts
│   │   │   ├── cart.service.ts
│   │   │   ├── moderation.service.ts
│   │   │   ├── report.service.ts
│   │   │   └── user.service.ts
│   │   ├── styles/
│   │   │   ├── auth.css
│   │   │   ├── home.css
│   │   │   ├── moderation.css
│   │   │   └── profile.css
│   │   ├── types/
│   │   │   ├── artwork.ts
│   │   │   ├── checkout.ts
│   │   │   ├── moderation.ts
│   │   │   ├── profile.ts
│   │   │   └── report.ts
│   │   ├── utils/
│   │   │   ├── checkoutFormatters.ts
│   │   │   ├── moderationStatus.ts
│   │   │   └── reportStatus.ts
│   │   ├── App.css
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

## Rotas principais da API

Com o back-end em execução (por padrão em `http://localhost:3333`):

- `GET /api/health` — verificação de status da API
- `/api/auth` — `POST /signup`, `POST /login`, `POST /forgot-password`, `POST /reset-password`
- `/api/users` — `GET /me`, `PATCH /me`, `PATCH /me/role`, `GET /:id/profile`, `POST /:id/follow`, `DELETE /:id/follow`
- `/api/artworks` — `GET /`, `GET /:id`, `GET /artist/me`, `POST /`, `PATCH /:id`, `POST /:id/steps`, `DELETE /:id`
- `/api/moderation` — `GET /submissions`, `PATCH /submissions/:id/review`, `PATCH /submissions/:id/notifications/read`, `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `GET /reports`, `PATCH /reports/:id/resolve`
- `/api/reports` — `POST /`
- `/api/admin` (somente administrador) — `GET /moderators`, `POST /moderators`, `PATCH /moderators/:id`

## Como executar localmente

### Pré-requisitos

- Node.js
- npm
- Docker e Docker Compose (ou uma instância local de PostgreSQL 16)

### 1. Subir o banco de dados

Na pasta `backend/`:

```bash
docker compose up -d
```

O `backend/docker-compose.yml` inicia um container PostgreSQL (`framer-postgres`) na porta `5432` com banco `framer_db`.

### 2. Configurar variáveis de ambiente

No diretório `backend/`, configure o arquivo `.env` com as seguintes variáveis:

```env
PORT=3333
DATABASE_URL="postgresql://usuario:senha@localhost:5432/framer_db?schema=public"
JWT_SECRET="sua_chave_secreta_jwt"
FRONTEND_URL="http://localhost:5173"

# Domínio do e-mail da empresa (contas de moderador)
COMPANY_EMAIL_DOMAIN="framer.com"

# Administrador criado por `npm run db:seed` (o e-mail deve ser do domínio da empresa)
ADMIN_NAME="Administrador Framer"
ADMIN_EMAIL="admin@framer.com"
ADMIN_PASSWORD="defina_uma_senha_forte"
```

No `frontend/`, caso a API esteja em outra URL, é possível definir `VITE_API_URL` (por padrão utiliza `http://localhost:3333/api`).

### 3. Instalar dependências, rodar migrações e iniciar o Back-End

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run server:dev
```

Outros scripts disponíveis em `backend/package.json`:
- `npm run server:build` — gera o Prisma Client e compila TypeScript (`tsc`)
- `npm run server:start` — aplica migrações e executa `dist/server.js`
- `npm run db:seed` — cria (ou atualiza) a conta do administrador a partir do `.env`
- `npm run lint` — executa o `oxlint`
- `npm run test` / `npm run test:e2e` — executa os testes com Jest

### 4. Instalar dependências e iniciar o Front-End

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A aplicação ficará disponível por padrão em `http://localhost:5173`.

Outros scripts disponíveis em `frontend/package.json`:
- `npm run build` — verifica tipos e gera o build de produção com Vite
- `npm run lint` — executa o `oxlint`
- `npm run preview` — pré-visualiza o build de produção

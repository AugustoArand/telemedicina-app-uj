# HealthTech — Telemedicina e Prontuário Eletrônico

Monorepo com **backend NestJS** (`backend/`) e **frontend Vue 3** (`frontend/`).

## Como rodar

```bash
# Banco PostgreSQL local
docker compose up -d

# API (http://localhost:3000/api) — aplica as migrations e popula o banco na primeira execução
cd backend && npm install && cp .env.example .env && npm run start:dev

# Web (http://localhost:5173) — faz proxy de /api para a API
cd frontend && npm install && npm run dev
```

### Migrations
Depois de alterar uma entidade, gere e versione a migration:

```bash
cd backend && npm run migration:generate -- src/database/migrations/NomeDaMudanca
```

As migrations pendentes rodam automaticamente quando a API sobe.

## Deploy (Railway)
Três serviços no mesmo projeto, cada um com seu `Dockerfile`:

| Serviço    | Root directory | Variáveis principais |
|------------|----------------|----------------------|
| `frontend` | `/frontend`    | `VITE_API_URL` (URL pública da API + `/api`, usada no build) |
| `api`      | `/backend`     | `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL do frontend), `TZ` |
| `Postgres` | —              | banco gerenciado pelo Railway |

### Contas de demonstração (senha `senha123`)
| Perfil   | E-mail                    | Observação               |
|----------|---------------------------|--------------------------|
| Médico   | medico@healthtech.dev     | PIN de assinatura `123456` |
| Paciente | paciente@healthtech.dev   | Convênio Unimed          |

Código de verificação pública de exemplo: `/verificar/HT2026DEMO`.

## Funcionalidades

**Paciente**
- Cadastro em 2 passos: dados pessoais + **convênio (lista pesquisável) ou consulta avulsa**
- Agendamento: especialidade → médico → dia → horário livre → tele/presencial → convênio/particular
- Minhas consultas (próximas / histórico, cancelamento, entrada na sala)
- **Receitas eletrônicas** (válidas, vencidas, solicitação de renovação)
- Atestados, pedidos de exame, laudos e encaminhamentos
- Meu prontuário: tipo sanguíneo, alergias, condições crônicas, medicamentos + histórico de evoluções

**Médico**
- Painel com **calendário mensal** de consultas, consultas do dia e **pendências de assinatura**
- Agenda semanal/diária com ações (confirmar, iniciar, finalizar, falta, cancelar)
- **Assinatura digital em lote** com PIN (hash SHA-256 + código de validação)
- Fila de solicitações dos pacientes (redigir ou recusar com motivo)
- Pacientes e **prontuário eletrônico** (evolução SOAP, sinais vitais, CID-10, alerta de alergias)
- Emissão de receita, pedido de exames, atestado, laudo e encaminhamento

**Comum**
- Sala de teleconsulta (câmera/microfone, compartilhar tela, chat, prontuário lateral para o médico)
- Documento imprimível/PDF com selo de assinatura
- Verificação pública de autenticidade (ex.: farmácias)

## Arquitetura do backend

| Módulo         | Responsabilidade |
|----------------|------------------|
| `auth`         | Cadastro/login com JWT (guard global + `@Public()` / `@Roles()`) |
| `users`        | Perfil, médicos, horários livres, pacientes do médico |
| `insurance`    | Lista de convênios |
| `appointments` | Agendamento, transições de status, entrada na sala |
| `documents`    | Receitas e demais documentos, solicitações, assinatura, verificação |
| `records`      | Evoluções clínicas (SOAP) |
| `dashboard`    | Indicadores do médico e do paciente |

Acesso ao prontuário exige **vínculo assistencial** (ao menos uma consulta entre médico e paciente).

## Próximos passos sugeridos
- Vídeo real entre participantes (WebRTC + sinalização via WebSocket, ou serviço como Daily/Twilio)
- Assinatura ICP-Brasil real (certificado A1/A3 / nuvem) no lugar do PIN simulado
- Pagamento das consultas avulsas, notificações por e-mail/WhatsApp, testes automatizados
- Trilha de auditoria de acesso ao prontuário (LGPD / CFM)

# 11 — Endpoints da API

> Contrato definido pelo **backend em português**, **mapeado a partir das `services` do front**
> (`auth`, `user`, `tutor`, `animal`, `dashboard`) e dos requisitos (RF/RN). Na integração, o front
> troca os mocks por chamadas reais usando estes nomes.

## Convenções gerais

- Base URL: `/` (ou prefixo `/api`).
- Autenticação: `Authorization: Bearer <token>` em tudo, exceto **🔓 Pública**.
- **URLs usam o `id` (UUID).** Busca amigável (codigo/numeroRegistro/CPF/nome) vai por **query param**.
- Paginação: `?page=1&limit=10`. Erros padronizados (ver [07](./07-padroes-e-convencoes.md)).
- RNF01: rotas protegidas por middleware/guard de autenticação.
- **`DELETE` = soft delete** (`ativo = false`), exceto onde indicado. Listagens retornam só `ativo = true`.

## Auth — `services/auth.service.ts`, `getCurrentUser`

| Método | Rota           | Acesso      | Descrição                                                  |
| ------ | -------------- | ----------- | ---------------------------------------------------------- |
| POST   | `/auth/login`  | 🔓 Pública  | `{ email, senha }` → `access_token` + usuário (RF01)       |
| GET    | `/auth/me`     | Autenticado | Usuário logado (`getCurrentUser`)                          |
| POST   | `/auth/logout` | Autenticado | Logout (RF06); com JWT stateless, o front descarta o token |

## Usuários — `services/user.service.ts` (somente ADMIN)

| Método | Rota            | Acesso | Descrição                                    |
| ------ | --------------- | ------ | -------------------------------------------- |
| GET    | `/usuarios`     | ADMIN  | Lista usuários (`getUsers`)                  |
| POST   | `/usuarios`     | ADMIN  | Cria usuário (`createUser`)                  |
| PATCH  | `/usuarios/:id` | ADMIN  | Atualiza usuário                             |
| DELETE | `/usuarios/:id` | ADMIN  | Remove (soft delete); **revalida senha admin** (RN03) e **não pode excluir a si mesmo** |

## Tutores — `services/tutor.service.ts`

| Método | Rota                   | Acesso          | Descrição                                          |
| ------ | ---------------------- | --------------- | -------------------------------------------------- |
| GET    | `/tutores`             | ADMIN, PROTETOR | Lista; `?busca=` por **nome ou CPF** (RN11)        |
| GET    | `/tutores/:id`         | ADMIN, PROTETOR | Detalha (`getTutorById`)                           |
| POST   | `/tutores`             | ADMIN, PROTETOR | Cria (`createTutor`)                               |
| PATCH  | `/tutores/:id`         | ADMIN, PROTETOR | Atualiza (`updateTutor`)                           |
| DELETE | `/tutores/:id`         | ADMIN           | Remove — **exige revalidar senha do admin** (RN03) |
| GET    | `/tutores/:id/animais` | ADMIN, PROTETOR | Animais vinculados (atende `animaisAdotadosIds`)   |

## Animais — `services/animal.service.ts`

| Método | Rota           | Acesso          | Descrição                                                                            |
| ------ | -------------- | --------------- | ------------------------------------------------------------------------------------ |
| GET    | `/animais`     | ADMIN, PROTETOR | Lista; filtros `?status=&especie=&busca=` (busca por **numeroRegistro**/nome — RN10) |
| GET    | `/animais/:id` | ADMIN, PROTETOR | Detalha                                                                              |
| POST   | `/animais`     | ADMIN, PROTETOR | Cadastra; gera `numeroRegistro` (RN04); exige campos RN05                            |
| PATCH  | `/animais/:id` | ADMIN, PROTETOR | Atualiza (`numeroRegistro` **imutável** — RN04)                                      |
| DELETE | `/animais/:id` | ADMIN           | Remove — **exige revalidar senha do admin** (RN03)                                   |

### Fotos do animal _(modelo a refinar — ver [12](./12-upload-arquivos.md))_

| Método | Rota                                   | Acesso          | Descrição                        |
| ------ | -------------------------------------- | --------------- | -------------------------------- |
| POST   | `/animais/:id/fotos`                   | ADMIN, PROTETOR | Adiciona foto (URL por enquanto) |
| PATCH  | `/animais/:id/fotos/:fotoId/principal` | ADMIN, PROTETOR | Define a foto principal          |
| DELETE | `/animais/:id/fotos/:fotoId`           | ADMIN, PROTETOR | Remove foto                      |

## Adoção (vínculo + histórico) — `AdocoesController` / `AdocoesModule` (Dev C)

> **Dono:** `AdocoesModule`. Ele importa `AnimaisModule` e `TutoresModule` (que exportam seus
> repositórios) para ler/atualizar animal e tutor. Rotas no recurso `/adocoes` (não aninhadas em
> `/animais`) para o ownership ficar claro.

| Método | Rota                       | Acesso          | Descrição                                                              |
| ------ | -------------------------- | --------------- | --------------------------------------------------------------------- |
| POST   | `/adocoes`                 | ADMIN, PROTETOR | Registra adoção: vincula tutor ao animal → `ADOTADO` (RN06, RN07)      |
| POST   | `/adocoes/:id/devolucao`   | ADMIN, PROTETOR | Devolução: fecha a adoção (`devolvidoEm`) e o animal volta `ACOLHIMENTO` |
| GET    | `/adocoes`                 | ADMIN, PROTETOR | Histórico de adoções; filtros `?tutorId=&animalId=&de=&ate=`           |

## Dashboard — `services/dashboard.service.ts`

| Método | Rota                | Acesso          | Descrição          |
| ------ | ------------------- | --------------- | ------------------ |
| GET    | `/dashboard/resumo` | ADMIN, PROTETOR | Métricas agregadas |

Resposta (chaves iguais ao `DashboardStats` do front):

```json
{ "totalAnimais": 5, "emAcolhimento": 3, "adotados": 2, "tutores": 12 }
```

## Relatórios — `RelatoriosController` / `RelatoriosModule`

Relatórios gerenciais **em PDF** (`Content-Type: application/pdf`, download como anexo), gerados com
`pdfmake` e fonte Roboto embutida. Todos seguem o mesmo padrão visual, voltado à gestão e à prestação
de contas: **capa** (logo do sistema e logo da ONG, título, período, emissão e índice), **resumo executivo** (indicadores +
texto descritivo), seções numeradas com **gráficos** (colunas, rosca, barras, progresso) e tabelas, e
**notas metodológicas**. Não há fichas individuais: a ficha de cada animal/acolhedor é impressa nas
respectivas telas.

| Método | Rota                             | Acesso | Filtros (query)        |
| ------ | -------------------------------- | ------ | ---------------------- |
| GET    | `/relatorios/animais`            | ADMIN  | `de`, `ate`, `especie` |
| GET    | `/relatorios/acolhedores`        | ADMIN  | `de`, `ate`            |
| GET    | `/relatorios/doacoes`            | ADMIN  | `de`, `ate`            |
| GET    | `/relatorios/doacoes-realizadas` | ADMIN  | `de`, `ate`            |

A logo da ONG fica em `assets/logo-ong.png` (raiz do projeto) e aparece na capa e no cabeçalho de
todas as páginas; sem o arquivo, o PDF é gerado sem ela.

- `de` / `ate`: ISO date-time (o front envia início/fim do dia local). Sem período = todo o histórico.
  `de > ate` → **400**.
- **Período:** define as movimentações contabilizadas e o eixo dos gráficos de evolução (semanas até
  ~1 mês, meses até ~15 meses, anos acima disso). A **situação atual** é sempre a da data de emissão.
- `especie` (animais): restringe todo o relatório a cães ou gatos.

Conteúdo de cada relatório:

- **Animais:** entradas, adoções (tempo médio até a adoção), devoluções (taxa), transferências e
  óbitos; evolução no período; animais por situação; cobertura de castração/vacinação; tabelas das
  movimentações; animais há mais de 90 dias em acolhimento.
- **Acolhedores** (tutores + adotantes, ver [regra de situação](./00-visao-geral.md#glossário)):
  perfil dos acolhedores, tempo de guarda, cadastros/adoções/devoluções do período, onde está cada
  animal adotado, adotantes com devolução e fila de espera pela primeira adoção.
- **Doações recebidas** (`/relatorios/doacoes`): arrecadação em dinheiro e quantidade de doações no tempo, doações por tipo,
  principais doadores, itens recebidos e estoque (entradas/saídas no período e saldo atual, com a
  mesma regra de saldo do módulo de estoque).
- **Doações realizadas** (`/relatorios/doacoes-realizadas`): histórico textual e descritivo das
  doações **feitas pela ONG**, separado das recebidas: resumo em texto, evolução no período,
  principais beneficiários e tabela cronológica (data, descrição, beneficiário, comprovante).

## Doações realizadas — `DoacoesRealizadasController` / `DoacoesRealizadasModule`

Doações feitas **pela ONG** (modelo `DoacaoRealizada`, tabela `doacoes_realizadas`). Ficam separadas
das doações recebidas (`/doacoes`): não têm doador nem geram movimentação de estoque.

| Método | Rota                                | Acesso          | Observação                                   |
| ------ | ----------------------------------- | --------------- | -------------------------------------------- |
| POST   | `/doacoes-realizadas`               | ADMIN, PROTETOR | `multipart/form-data` (ver abaixo)           |
| GET    | `/doacoes-realizadas`               | ADMIN, PROTETOR | paginação + `busca`, `de`, `ate` (YYYY-MM-DD) |
| GET    | `/doacoes-realizadas/:id`           | ADMIN, PROTETOR |                                              |
| GET    | `/doacoes-realizadas/:id/documento` | ADMIN, PROTETOR | devolve o comprovante (`inline`)             |

- Campos do `POST`: `descricao` (obrigatório), `beneficiario` (opcional), `dataDoacao` (`YYYY-MM-DD`,
  não pode ser futura) e o arquivo `documento` (obrigatório; JPG, PNG, WEBP, PDF, DOC ou DOCX até
  10 MB).
- O comprovante é guardado **no banco** (`bytea`), não no disco: o disco da hospedagem (Render) é
  apagado a cada deploy. As listagens nunca trazem o conteúdo do arquivo, só nome, tipo e tamanho.

---

## Exemplos de payload

### `POST /auth/login`

```json
// request
{ "email": "admin@sosbichosolto.com", "senha": "Admin@123" }
// response 200
{
  "access_token": "eyJhbGc...",
  "usuario": { "id": "uuid", "codigo": 1, "nome": "Malba Vinicius", "email": "admin@sosbichosolto.com", "perfil": "ADMIN" }
}
```

### `POST /tutores`

```json
{
  "nome": "Ana Clara Santos",
  "cpf": "390.533.447-05",
  "telefone": "(82) 99912-3456",
  "email": "ana.clara@email.com",
  "endereco": "Rua Pedro Oliveira, 145 - Centro, Arapiraca/AL",
  "dataNascimento": "1992-03-15"
}
```

### `POST /animais`

```json
// numeroRegistro NÃO é enviado — o back gera (RN04)
{
  "nome": "Rex",
  "especie": "CAO",
  "raca": "SRD",
  "sexo": "MACHO",
  "porte": "GRANDE",
  "cor": "Caramelo",
  "pesoInicial": 7.2,
  "castrado": true,
  "vacinado": true,
  "localResgate": "Centro, Arapiraca/AL",
  "observacoes": "Em tratamento de verminose.",
  "fotos": [{ "url": "https://exemplo.com/rex.jpg", "principal": true }]
}
// response 201 — inclui o numeroRegistro gerado
{ "id": "uuid", "numeroRegistro": "20.06.2026.1", "status": "ACOLHIMENTO", "tutorId": null, "...": "..." }
```

### `POST /adocoes`

```json
// request (protetorId = usuário logado, vem do token)
{
  "animalId": "uuid-do-animal",
  "tutorId": "uuid-do-tutor",
  "observacoes": "Adoção responsável, casa com quintal."
}
// efeito: animal.tutorId = tutorId, animal.status = "ADOTADO", nova linha em `adocoes`
```

### `POST /adocoes/:id/devolucao`

```json
// request
{ "observacoes": "Tutor mudou de cidade." }
// efeito: adocoes.devolvidoEm = now(), devolvidoPorId = usuário logado;
//         animal volta para ACOLHIMENTO e tutorId = null (a linha de adoção fica como histórico)
```

### `DELETE` com revalidação (animais, tutores, usuários — RN03)

```json
// request body — revalidação da senha do admin logado
{ "senhaAdmin": "Admin@123" }
// efeito: soft delete (ativo = false); resposta 200
```

> ⚠️ Enviar **body em requisição DELETE** funciona em NestJS/axios/fetch, mas alguns proxies/CDNs
> descartam o corpo de um DELETE. Se isso ocorrer em produção, o plano B é trocar por um POST de
> confirmação (ex.: `POST /animais/:id/exclusao` com o mesmo body).

---

## De-para front ↔ back (campos a ajustar na integração)

O front mistura PT/EN; ao integrar, alinhar para o padrão do back (PT):

| Front (mock)                                            | Back (API)                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Animal: `esp`, `peso`, `pesoAt`, `local`, `obs`, `data` | `especie`, `pesoInicial`, `pesoAtual`, `localResgate`, `observacoes`, `criadoEm`            |
| Animal status `'Acolhimento'`/`'Adotado'`               | enum `ACOLHIMENTO`/`ADOTADO`                                                                |
| Animal espécie `'Cão'`/`'Gato'`                         | enum `CAO`/`GATO`                                                                           |
| User: `name`, `role`, `createdAt`                       | `nome`, `perfil`, `criadoEm`                                                                |
| User role `'admin'`/`'protetor'`                        | enum `ADMIN`/`PROTETOR`                                                                     |
| Tutor `animaisAdotadosIds`                              | derivado de `GET /tutores/:id/animais`                                                      |
| _(não existem no front ainda)_                          | `porte`, `castrado`, `vacinado`, `dataNascimento` — o form de animal precisará adicioná-los |

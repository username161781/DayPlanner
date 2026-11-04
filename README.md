# DayPlanner — дневник и планировщик задач на день (MVP)

Микросервисное веб-приложение: API Gateway на GraphQL, три сервиса на Node.js/TypeScript (MVC внутри каждого), MongoDB (база на сервис), клиент на HTML/JS за Nginx.

```
web-client (Nginx :8080) ──/graphql──► api-gateway (Apollo, :4000)
                                         ├─► auth-service  (:4001) ─► auth_db
                                         ├─► task-service  (:4002) ─► task_db
                                         └─► diary-service (:4003) ─► diary_db
```

## Структура

```
api-gateway/          GraphQL SDL (src/schema.graphql), резолверы, проверка JWT
services/
  auth-service/       регистрация, вход, JWT  (models / views / controllers / routes)
  task-service/       задачи на день, стратегия сортировки
  diary-service/      записи дневника, поиск по тегу
web-client/           SPA (index.html, app.js, style.css) + nginx.conf
k8s/                  манифесты Kubernetes
docker-compose.yml    локальный запуск
Jenkinsfile           CI/CD
```

## Запуск в Docker Compose

```bash
docker compose up --build
# приложение:      http://localhost:8080
# GraphQL Sandbox: http://localhost:4000/graphql
```

## Запуск в Kubernetes (minikube)

```bash
minikube start --memory=4096
eval $(minikube docker-env)          # собирать образы прямо в minikube
docker compose build                 # образы dayplanner/*:1.0
kubectl apply -f k8s/
kubectl -n dayplanner get pods -w    # дождаться Running
minikube service web-client -n dayplanner   # откроет приложение (NodePort 30080)
```

Масштабирование: `kubectl -n dayplanner scale deployment task-service --replicas=4`.

## Запуск без Docker (разработка)

Нужен MongoDB на `localhost:27017`. В каждом из четырёх каталогов (`services/*`, `api-gateway`):

```bash
npm install && npm run build && npm start
```

Клиент: открыть `web-client/index.html` через любой статический сервер, указав в консоли
`window.DAYPLANNER_API = 'http://localhost:4000/graphql'` перед загрузкой, либо проксировать `/graphql`.

## Пример запросов GraphQL

```graphql
mutation { register(email: "o@mail.kz", password: "secret1", name: "O") { token } }

# далее с заголовком Authorization: Bearer <token>
mutation { createTask(input: { date: "2026-11-04", title: "Подготовить лекцию", priority: HIGH, startTime: "09:00" }) { id } }
query    { daySummary(date: "2026-11-04") { total done completionPercent tasks { title status } entries { title mood } } }
```

## Jenkins

1. Создать Multibranch Pipeline на репозиторий git.
2. Добавить credentials: `docker-registry` (логин/пароль реестра) и `kubeconfig` (файл).
3. Задать переменную `DOCKER_REGISTRY` (например `docker.io/<логин>`).
4. Коммит в `main` → typecheck → сборка образов → push → `kubectl apply` + rolling update.

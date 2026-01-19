# EventHub — Event Management Backend

Backend d’une application de gestion d’événements (conférences, meetups) avec authentification, création d’événements, inscription et suivi des participants.

## Stack
- Node.js + Express
- MongoDB + Mongoose
- JWT (auth)
- Zod (validation)

## Démarrage rapide (local)

1) Installer les dépendances
```bash
npm install
```

2) Configurer l’environnement
```bash
cp .env.example .env
```

3) Lancer MongoDB (exemple)
```bash
docker run -d --name mongo -p 27017:27017 mongo:7
```

4) Démarrer l’API
```bash
npm run dev
```

L’API écoute par défaut sur `http://localhost:4000`.

## Démarrage (Docker Compose)
```bash
docker compose up --build
```

## Variables d’environnement
Voir `.env.example`.

## Principales routes

Base: `/api/v1`

### Auth
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me` (token requis)

### Events
- `GET /events` (filtres + pagination)
- `GET /events/:eventId`
- `POST /events` (role: organizer/admin)
- `PATCH /events/:eventId` (organizer du event ou admin)
- `DELETE /events/:eventId` (organizer du event ou admin)

### Inscription / Participants
- `POST /events/:eventId/register` (role: attendee/organizer/admin)
- `POST /events/:eventId/cancel` (annuler sa participation)
- `GET /events/:eventId/participants` (organizer/admin)
- `PATCH /events/:eventId/participants/:userId/check-in` (organizer/admin)

### Mes inscriptions
- `GET /me/registrations` (token requis)

## Exemple (curl)

Créer un compte et se connecter:
```bash
curl -X POST http://localhost:4000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Sara","email":"sara@mail.com","password":"Passw0rd!","role":"organizer"}'

curl -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"sara@mail.com","password":"Passw0rd!"}'
```

Créer un événement (remplacer TOKEN):
```bash
curl -X POST http://localhost:4000/api/v1/events \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer TOKEN' \
  -d '{
    "title":"Conf IA",
    "description":"Talks & networking",
    "type":"conference",
    "location":{"mode":"in_person","address":"Montpellier"},
    "startAt":"2026-03-10T09:00:00.000Z",
    "endAt":"2026-03-10T18:00:00.000Z",
    "capacity":200,
    "tags":["ai","backend"]
  }'
```

## Licence
MIT

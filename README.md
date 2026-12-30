# Digital Book - NestJS

## Description

Digital Book is a comprehensive application designed to offer a rich set of features for book enthusiasts and knowledge workers. The platform provides an enjoyable reading experience with integrated tools for PDFs, search capabilities, AI-powered assistance, and note-taking functionality.

This backend API currently implements the **Notes feature** - a sophisticated note management system with rich text editing using Quill Delta format. The Notes feature includes:

- Rich text editing with Quill Delta format
- Organization with tags and categories
- Soft deletion and favorites
- Search capabilities

As the project grows, features like Notes can evolve into independent microservices, enabling flexible scaling and deployment strategies.

Built with [NestJS](https://nestjs.com) - a progressive Node.js framework for building efficient and scalable server-side applications.

### Tech Stack

- **Framework**: NestJS
- **Language**: TypeScript
- **Storage**: Firebase Dataconnect
- **Documentation**: Swagger/OpenAPI
- **Validation**: class-validator & class-transformer

## API Documentation

### Access Documentation

Once the server is running, visit:

#### API

**Local**

- Swagger: [http://localhost:3000/docs](http://localhost:3000/docs)
- YAML: [http://localhost:3000/docs-yaml](http://localhost:3000/docs-yaml)
- JSON: [http://localhost:3000/docs-json](http://localhost:3000/docs-json)

**Remote**

Staging:

- Swagger: [https://us-central1-digital-book-fbaa0.cloudfunctions.net/api/docs](https://us-central1-digital-book-fbaa0.cloudfunctions.net/api/docs)
- YAML: [https://us-central1-digital-book-fbaa0.cloudfunctions.net/api/docs-yaml](https://us-central1-digital-book-fbaa0.cloudfunctions.net/api/docs-yaml)
- JSON: [https://us-central1-digital-book-fbaa0.cloudfunctions.net/api/docs-json](https://us-central1-digital-book-fbaa0.cloudfunctions.net/api/docs-json)

Production:

- Swagger: ...
- YAML: ...
- JSON: ...

### Import to Postman

You can import the OpenAPI spec directly into Postman:

1. Start the development server: `npm run start:dev` (or use a remote URL)
2. In Postman: **Import** → **Link**
3. Enter: `http://localhost:3000/docs-json` (or the remote one)
4. Click **Continue** and **Import**

This automatically generates a complete Postman collection from the live API specification.

## Project setup

This project uses [Volta](https://volta.sh/) to automatically manage the correct Node.js version.

### 1. Install prerequisites

<details>
<summary><strong>macOS / Linux (bash)</strong></summary>

```bash
# Install Volta
$ curl https://get.volta.sh | bash

# Install GCloud CLI (deprecated)
# Please check: https://docs.cloud.google.com/sdk/docs/install-sdk#deb

# Install Firebase CLI globally
$ npm install -g firebase-tools (deprecated)

# Start Postgres, create & apply the initial SQL migration, and start the API
$ sudo docker compose up -d postgres
$ sudo npx prisma migrate dev --name init
$ sudo docker compose up --build
```

</details>

<details>
<summary><strong>Windows (PowerShell / cmd)</strong></summary>

```powershell
# Install Volta
> winget install Volta.Volta

# Install GCloud CLI (deprecated)
# Please check: https://docs.cloud.google.com/sdk/docs/install-sdk#windows (deprecated)

# Install Firebase CLI globally
> npm install -g firebase-tools (deprecated)
```

</details>

### 2. Install dependencies

Open a new terminal so Volta picks up the Node version pinned in `package.json`, then run:

```bash
$ npm install
```

### 3. Authenticate with Firebase and GCloud

```bash
$ firebase login
$ gcloud auth application-default login
```

### 4. Configure environment variables

Copy the example file and fill in the values (see [Project settings](https://console.firebase.google.com/project/digital-book-fbaa0/settings/general) for the Firebase web config):

<details>
<summary><strong>macOS / Linux (bash)</strong></summary>

```bash
$ cp .env.example .env.local
```

</details>

<details>
<summary><strong>Windows (PowerShell / cmd)</strong></summary>

```powershell
> Copy-Item .env.example .env.local   # PowerShell
> copy .env.example .env.local        # cmd
```

</details>

Without this file, requests from the frontend/Postman will fail with missing project/config errors even if the backend and emulators are running fine.

### 5. Generate the Data Connect SDK and start emulators

```bash
$ firebase dataconnect:sdk:generate
$ firebase emulators:start
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deploy

Using Google Cloud with Firebase.

- [Project Overview](https://console.firebase.google.com/project/digital-book-fbaa0/overview)
- [Project settings](https://console.firebase.google.com/project/digital-book-fbaa0/settings/general/web:NGI3MTIzYzgtMDA5ZS00NjNmLTgyOTUtYWEwZDM2NjdiOTU5)
- [Hosting](https://console.firebase.google.com/project/digital-book-fbaa0/hosting/sites/digital-book-fbaa0)
- [Functions](https://console.firebase.google.com/project/digital-book-fbaa0/functions)
- [SQL connect](https://console.firebase.google.com/project/digital-book-fbaa0/dataconnect/locations/us-east4/services/digital-book-fbaa0-service/data?selectedTab=Note&view=table-view&r=2)
- [Users](https://console.firebase.google.com/project/digital-book-fbaa0/authentication/users)

### Some Docs

- [Sign in users with email and password](https://docs.cloud.google.com/identity-platform/docs/sign-in-user-email)
- [SQL connect](https://firebase.google.com/docs/sql-connect)

### Some Commands

`firebase login --reauth` <br>
`firebase login:ci` (generate a new token) <br>
`firebase dataconnect:sql:shell --project digital-book-fbaa0` (Open Cloud SQL Shell) <br>
`firebase dataconnect:sdk:generate` (generate new schema, queries, mutations)

## License

[MIT](LICENSE)

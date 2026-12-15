# 🧠 Skill Map

A network-based skill visualization platform built with Nuxt 4.

Skill Map represents skills the way they actually behave in real life: **interconnected, cross-domain, and evolving**. Instead of flat lists, skills are displayed as a **graph (network map)** where relationships between abilities, knowledge areas, and disciplines become visible and explorable.

---

## ✨ What is Skill Map?

Most systems treat skills like checkboxes.

Skill Map treats them like a **living network**.

A single skill can:

- Branch into multiple domains
- Connect across disciplines
- Evolve through relationships with other skills

### 🌐 Example Connections

Not limited to tech:

- **TypeScript** → Backend / Frontend → Node.js / Vue
- **Photography** → Lighting → Composition → Editing
- **Cooking** → Knife Skills → Food Safety → Recipe Design
- **Communication** → Writing → Public Speaking → Negotiation

Different domains. Same structure.

---

## ✨ Features

### 🔗 Skill Network Visualization

- Interactive graph powered by D3
- Skills connected based on relationships
- Explore clusters across _any domain_

### 👤 User Skill Profiles

- Add skills to your profile
- Assign **proficiency levels**
- Visualize your personal skill network

### 👥 Skill Comparison

- Compare your skills with:
  - The entire skill map
  - Other users

- Focus on **skill overlap**, not proficiency ranking

### 📊 Dual View Modes

- **Graph View**: Network-based visualization
- **Table View**: Structured, sortable data

### 🔍 User Lookup (Optional)

- Enrich user display names via external API
- Falls back gracefully if not configured

---

## 🏗️ Tech Stack

- **Frontend**: Nuxt 4
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Graph Rendering**: D3.js
- **Authentication**: OIDC via `nuxt-auth-utils`

---

## 🚀 Getting Started

### 1. Install dependencies

```bash
npm install
```

---

### 2. Setup Environment Variables

Create a `.env` file:

```env
# Required
DATABASE_URL=

# Optional (Disable Authentication)
# When set to true, authentication is completely disabled
# and OIDC configuration is not required.
NUXT_PUBLIC_AUTH_DISABLED=

# Required only if authentication is enabled
NUXT_OAUTH_OIDC_OPENID_CONFIG=
NUXT_OAUTH_OIDC_CLIENT_ID=
NUXT_SESSION_PASSWORD=

# Optional (User Lookup)
NUXT_PUBLIC_USER_LOOKUP_URL=
NUXT_PUBLIC_USER_LOOKUP_IDENTIFIER_FIELD=
NUXT_PUBLIC_USER_LOOKUP_DISPLAY_NAME_FIELD=

# Optional (OIDC identifier override)
NUXT_PUBLIC_AUTH_OIDC_IDENTIFIER_FIELD=

# Optional (Admin Authorization)
NUXT_PUBLIC_SKILL_MAP_ADMIN_ROLE=
NUXT_SKILL_MAP_ADMIN_SCOPE=
```

---

## 🔐 Authentication

This app uses OIDC via `nuxt-auth-utils`.

Authentication can also be completely disabled by setting:

```env
NUXT_PUBLIC_AUTH_DISABLED=true
```

When authentication is disabled, the following variables are no longer required:

```env
NUXT_PUBLIC_AUTH_OIDC_IDENTIFIER_FIELD=
NUXT_OAUTH_OIDC_OPENID_CONFIG=
NUXT_OAUTH_OIDC_CLIENT_ID=
NUXT_SESSION_PASSWORD=
```

If authentication is enabled, this is the expected payload:

```ts
interface User {
  sub?: string;
  name?: string;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
}
```

### Identifier Behavior

- Default identifier: `preferred_username`
- Override via:

```env
NUXT_PUBLIC_AUTH_OIDC_IDENTIFIER_FIELD=sub
```

### Admin Authorization (Optional)

Admin authorization restricts skill creation, editing, and deletion to users with a designated role.

**Both** of the following variables must be set to enable it. If either is missing or empty, no admin restrictions are enforced and all authenticated users have full access.

| Variable | Description |
|---|---|
| `NUXT_PUBLIC_SKILL_MAP_ADMIN_ROLE` | Client role name that identifies Skill Map administrators. Exposed to the frontend — must not contain sensitive information. |
| `NUXT_SKILL_MAP_ADMIN_SCOPE` | OIDC scope requested during login to obtain the admin role claim. Only requested when both variables are configured. |

```env
NUXT_PUBLIC_SKILL_MAP_ADMIN_ROLE=skill-map-admin-role
NUXT_SKILL_MAP_ADMIN_SCOPE=skill-map-admin-scope
```

**Expected behavior:**

| User | Behavior |
|---|---|
| Admin role present | Can create, update, and delete skills. |
| Admin role absent | Can view skills; skill modification controls are hidden. |
| Admin authorization not configured | No restrictions enforced. |

#### OIDC Provider Requirements

The application reads the admin role from the **access token**, not UserInfo. The access token must contain the following claim structure:

```json
{
  "resource_access": {
    "<client_id>": {
      "roles": ["skill-map-admin-role"]
    }
  }
}
```

- `<client_id>` must match `NUXT_OAUTH_OIDC_CLIENT_ID`.
- The role name must match `NUXT_PUBLIC_SKILL_MAP_ADMIN_ROLE`.
- Users without the configured role in this claim are treated as non-admins.

Not all OIDC providers use this claim structure natively. If using a provider other than Keycloak, configure it to produce the same structure, or adapt the role extraction in `server/routes/auth/oidc.get.ts`.

#### Keycloak Setup

1. Under the Skill Map client, create a **client role** matching `NUXT_PUBLIC_SKILL_MAP_ADMIN_ROLE` (e.g. `skill-map-admin-role`).
2. Create a **client scope** matching `NUXT_SKILL_MAP_ADMIN_SCOPE` (e.g. `skill-map-admin-scope`).
3. Add a protocol mapper to the scope that includes client roles in the access token under `resource_access` (Keycloak's built-in `roles` claim type).
4. Assign the scope to the Skill Map client as an **optional scope** — the application only requests it when admin authorization is configured.
5. Assign the client role to the users or groups that should have admin access.
6. Verify that the client's role scope mappings permit the admin role to appear in issued tokens.

---

## 👥 User Lookup Behavior

If configured:

- Fetches user display data from external API
- Maps identifier and display name fields

If NOT configured:

- Falls back to `user_id` stored in the database

---

## 🗄️ Database & Migrations

### Generate migrations

```bash
npm run db:generate
```

### Run migrations

```bash
npm run db:migrate
```

### Docker auto-migration

On container startup:

- Runs migrations **only if `DATABASE_URL` is set**
- Does NOT delete existing data

---

## 🧭 How It Works

### Skill Graph Model

Each skill:

- Can connect to multiple other skills
- Can belong to multiple domains
- Forms part of a **non-linear network**

This enables:

- Cross-domain learning paths
- Flexible skill representation
- Real-world complexity instead of rigid hierarchies

---

## 🧪 Development

```bash
npm run dev
```

---

## ⚠️ Notes

- Migration files must stay consistent across environments
- Graph performance depends on number of nodes (D3 simulation)

---

## 💡 Vision

Skill Map is designed to answer a simple idea:

> Skills don’t live in silos.
> They grow through connection.

Whether it’s technology, arts, trades, or soft skills, everything fits into the same network.

# Asana Clone - Project Management

A project management tool inspired by Asana, built with Next.js, Express, and MySQL.

## Features

- **Board/Kanban View**: Drag and drop tasks between columns
- **List View**: Table view with sorting and filtering
- **Timeline/Gantt View**: Visual project timeline
- **Task Management**: Create, edit, delete tasks with subtasks
- **User Authentication**: Register and login
- **Team Collaboration**: Invite members, assign tasks

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: MySQL with Prisma ORM
- **UI Components**: Radix UI
- **Drag & Drop**: @dnd-kit

## Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8+
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd asana-clone
```

2. Setup Backend
```bash
cd backend
npm install
cp .env.example .env  # Configure your database
npx prisma db push
npm run dev
```

3. Setup Frontend
```bash
cd frontend
npm install
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

### Environment Variables

**Backend (.env)**
```
DATABASE_URL="mysql://root:password@localhost:3306/asana_clone"
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"
PORT=5000
CORS_ORIGIN="http://localhost:3000"
```

**Frontend (.env.local)**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Project Structure

```
asana-clone/
├── backend/                # Express API server
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── middleware/     # Auth middleware
│   │   └── index.ts       # Server entry
│   └── prisma/            # Database schema
├── frontend/              # Next.js app
│   ├── src/
│   │   ├── app/           # Pages
│   │   ├── components/    # UI components
│   │   ├── stores/        # State management
│   │   └── types/         # TypeScript types
│   └── public/
└── README.md
```

## API Endpoints

- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project
- And more...

## License

MIT

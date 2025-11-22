# Contributing to Lovebirds

Thank you for your interest in contributing! This guide will help you get started.

## Development Setup

1. **Fork and clone the repository**
```bash
git clone https://github.com/yourusername/lovebirds.git
cd lovebirds
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your credentials
```

4. **Set up database**
```bash
npm run db:push
```

5. **Start development server**
```bash
npm run dev
```

## Project Structure

```
├── client/          # React frontend
├── server/          # Express backend
├── shared/          # Shared types/schemas
├── migrations/      # Database migrations
└── scripts/         # Utility scripts
```

## Code Style

### TypeScript
- Use TypeScript for all new code
- Prefer interfaces over types for object shapes
- Use `const` over `let` when possible
- Add JSDoc comments for complex functions

### React
- Use functional components with hooks
- No explicit React imports (JSX transformer handles it)
- Add `data-testid` to all interactive elements
- Use shadcn/ui components (don't create custom ones)

### Backend
- Keep routes thin - business logic goes in services
- Validate with Zod schemas
- Use the storage interface for database operations
- Always handle errors properly

### Database
- Update `shared/schema.ts` first
- Never manually write SQL migrations
- Use `npm run db:push` to sync schema
- **NEVER change existing ID column types**

### Styling
- Use Tailwind utility classes
- Follow existing component patterns
- Support dark mode with `dark:` variants
- Use existing shadcn components

## Git Workflow

1. **Create a feature branch**
```bash
git checkout -b feature/your-feature-name
```

2. **Make your changes**
- Write clear, focused commits
- Follow commit message format below

3. **Test your changes**
```bash
npm run build  # Ensure it builds
# Test manually in browser
```

4. **Push and create PR**
```bash
git push origin feature/your-feature-name
```

## Commit Message Format

```
type(scope): subject

body (optional)

footer (optional)
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(activities): add location-based sorting

fix(auth): resolve session expiration issue

docs(readme): update installation instructions

refactor(api): simplify activity routes
```

## Pull Request Guidelines

### Before Submitting
- [ ] Code builds successfully (`npm run build`)
- [ ] TypeScript compiles without errors (`npx tsc --noEmit`)
- [ ] No console errors in browser
- [ ] Tested in both light and dark mode
- [ ] Added `data-testid` to new interactive elements
- [ ] Updated documentation if needed

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How to test these changes

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] Code builds successfully
- [ ] TypeScript compiles without errors
- [ ] Tested in browser
- [ ] Dark mode works
- [ ] Added data-testid attributes
```

## Adding New Features

### 1. Database Changes

Update `shared/schema.ts`:
```typescript
export const myTable = pgTable("my_table", {
  id: serial("id").primaryKey(),
  // ... fields
});

export const insertMyTableSchema = createInsertSchema(myTable);
export type InsertMyTable = z.infer<typeof insertMyTableSchema>;
export type MyTable = typeof myTable.$inferSelect;
```

### 2. Storage Interface

Update `server/storage.ts`:
```typescript
interface IStorage {
  getMyItems(): Promise<MyTable[]>;
  createMyItem(data: InsertMyTable): Promise<MyTable>;
}

// Implement in DbStorage class
```

### 3. Service Layer (if complex logic)

Create `server/services/myService.ts`:
```typescript
export class MyService {
  constructor(private storage: IStorage) {}
  
  async processMyItem(data: any) {
    // Business logic here
    return this.storage.createMyItem(data);
  }
}
```

### 4. API Routes

Add to `server/routes.ts`:
```typescript
router.get("/api/my-items", async (req, res) => {
  const items = await storage.getMyItems();
  res.json(items);
});

router.post("/api/my-items", async (req, res) => {
  const parsed = insertMyTableSchema.parse(req.body);
  const item = await storage.createMyItem(parsed);
  res.json(item);
});
```

### 5. Frontend Component

Create `client/src/pages/my-page.tsx`:
```typescript
export default function MyPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['/api/my-items']
  });

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      {data?.map(item => (
        <div key={item.id}>{item.name}</div>
      ))}
    </div>
  );
}
```

### 6. Register Route

Update `client/src/App.tsx`:
```typescript
<Route path="/my-page" component={MyPage} />
```

## Common Pitfalls

### ❌ Don't Do This
```typescript
// Explicit React import
import React from 'react';

// Custom button when shadcn exists
<div className="bg-primary text-white px-4 py-2 rounded">

// Changing ID column types
id: varchar("id").primaryKey(), // Was serial before!

// Direct database queries in routes
router.get('/api/items', async (req, res) => {
  const items = await db.select().from(items); // ❌
});

// Using process.env on frontend
const apiKey = process.env.STRIPE_KEY; // ❌
```

### ✅ Do This Instead
```typescript
// No React import needed

// Use shadcn Button
<Button variant="default">Click me</Button>

// Keep existing ID types
id: serial("id").primaryKey(), // Keep it serial!

// Use storage interface
router.get('/api/items', async (req, res) => {
  const items = await storage.getItems(); // ✅
});

// Use import.meta.env with VITE_ prefix
const apiKey = import.meta.env.VITE_STRIPE_KEY; // ✅
```

## Database Migrations

### Safe Pattern
```bash
# 1. Update shared/schema.ts
# 2. Sync to database
npm run db:push

# If conflicts:
npm run db:push --force
```

### Dangerous Operations
- Never change primary key types
- Be careful dropping columns with data
- Test migrations on dev database first

## Testing

Currently manual testing required. When adding features:

1. **Test happy path**
   - Feature works as expected
   - Data persists correctly

2. **Test error cases**
   - Invalid input handled
   - Network errors handled
   - Empty states work

3. **Test edge cases**
   - Very long text
   - Special characters
   - Concurrent operations

## Documentation

When adding features, update:

- `README.md` - If setup changes
- `.cursorrules` - If patterns change
- `replit.md` - For architectural decisions
- Code comments - For complex logic

## Getting Help

- **Questions**: Open a Discussion on GitHub
- **Bugs**: Open an Issue with reproduction steps
- **Features**: Open an Issue with detailed description

## Code Review

Your PR will be reviewed for:

1. **Code Quality**
   - Follows style guidelines
   - Well-organized and readable
   - Proper error handling

2. **Architecture**
   - Follows existing patterns
   - Appropriate abstraction level
   - Doesn't duplicate code

3. **Security**
   - No exposed secrets
   - Proper input validation
   - Safe database operations

4. **Performance**
   - Efficient queries
   - Appropriate caching
   - No N+1 queries

## License

By contributing, you agree that your contributions will be licensed under the same license as the project.

---

Thank you for contributing to Lovebirds! 🎉

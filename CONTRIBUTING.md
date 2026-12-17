# Contributing to PropChain Frontend

Thank you for your interest in contributing to PropChain Frontend! This guide will help you get started with contributing to our decentralized real estate platform.

## 🚀 Getting Started

### Prerequisites

Before you start contributing, make sure you have:

- **Node.js** v18+ (LTS recommended)
- **npm** package manager (this repo pins `npm` via `packageManager` in `package.json` and only commits `package-lock.json`)
- **Git** version control
- **Web3 Wallet** (MetaMask, Trust Wallet, etc.) for testing
- **GitHub account** for collaboration

### Development Setup

1. **Fork the Repository**

   ```bash
   # Fork the repository on GitHub, then clone your fork
   git clone https://github.com/YOUR_USERNAME/PropChain-FrontEnd.git
   cd PropChain-FrontEnd
   ```

2. **Add Upstream Remote**

   ```bash
   git remote add upstream https://github.com/MettaChain/PropChain-FrontEnd.git
   ```

3. **Install Dependencies**

   ```bash
   npm install
   ```

4. **Set Up Environment Variables**

   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

   Key variables to configure:

   | Variable                          | Description                | Example                                 |
   | --------------------------------- | -------------------------- | --------------------------------------- |
   | `NEXT_PUBLIC_API_URL`             | Backend REST API base URL  | `http://localhost:3001`                 |
   | `NEXT_PUBLIC_WS_URL`              | WebSocket server URL       | `ws://localhost:3001`                   |
   | `NEXT_PUBLIC_BLOCKCHAIN_NETWORK`  | Target network name        | `sepolia`                               |
   | `NEXT_PUBLIC_RPC_URL`             | Ethereum JSON-RPC endpoint | `https://sepolia.infura.io/v3/YOUR_KEY` |
   | `NEXT_PUBLIC_CHAIN_ID`            | EVM chain ID (decimal)     | `11155111`                              |
   | `NEXT_PUBLIC_ENABLE_TESTNET`      | Enable testnet features    | `true`                                  |
   | `NEXT_PUBLIC_GOOGLE_ANALYTICS_ID` | GA4 measurement ID         | `G-XXXXXXXXXX`                          |
   | `NEXT_PUBLIC_SENTRY_DSN`          | Sentry error tracking DSN  | `https://...@sentry.io/...`             |

   > **Never commit `.env` to version control.** It is already listed in `.gitignore`.

5. **Start Development Server**
   ```bash
   npm run dev
   ```

## 📋 How to Contribute

### Reporting Issues

1. **Search Existing Issues**: Check if the issue has already been reported
2. **Use Templates**: Use the appropriate issue template
3. **Provide Details**: Include steps to reproduce, expected vs actual behavior
4. **Add Screenshots**: Include screenshots for UI issues
5. **Environment Info**: Include OS, browser, and Node.js version

### Submitting Pull Requests

1. **Create a Branch**

   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

2. **Make Your Changes**
   - Follow the code style guidelines
   - Write clean, readable code
   - Add tests for new functionality
   - Update documentation if needed

3. **Test Your Changes**

   ```bash
   # Run tests
   npm test

   # Run type checking
   npm run typecheck

   # Run linting
   npm run lint

   # Build the project
   npm run build
   ```

4. **Commit Your Changes**

   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

5. **Push to Your Fork**

   ```bash
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request**
   - Use descriptive title and description
   - Link related issues
   - Add screenshots for UI changes
   - Request review from maintainers

## 🎯 Contribution Areas

We welcome contributions in the following areas:

### 🏠 Core Features

- Property browsing and search functionality
- Wallet connection and Web3 integration
- Smart contract interactions
- Portfolio management
- Transaction history

### 🎨 UI/UX Improvements

- Component library enhancements
- Responsive design fixes
- Accessibility improvements
- Performance optimizations
- Design system updates

### 🔧 Technical Improvements

- Code refactoring and optimization
- Testing coverage improvements
- Documentation updates
- Build process enhancements
- Security improvements

### 📚 Documentation

- API documentation
- Component documentation
- Tutorial creation
- Translation contributions
- README improvements

## 📝 Coding Standards

### Code Style

We use the following tools to maintain code quality:

- **ESLint**: JavaScript/TypeScript linting
- **Prettier**: Code formatting
- **TypeScript**: Type safety
- **Husky**: Git hooks for pre-commit checks
- **gitleaks**: Pre-commit hook to prevent committing secrets

**Auto-format before committing**:

```bash
npm run lint -- --fix   # auto-fix ESLint issues
```

#### JSDoc on exported APIs

`jsdoc/require-jsdoc` is active, but deliberately scoped — it is not a
document-everything rule:

| Scope | Rule |
|---|---|
| `src/lib/**`, `src/hooks/**` | **Required** on exported functions and classes |
| Everything else under `src/` | Off |
| Tests, stories, `*.d.ts` | Off |

Two things narrow it. `publicOnly: true` means only declarations other modules
can reach are covered, so internal helpers, inline callbacks and arrow functions
are exempt. The file patterns then limit it to the shared infrastructure in
`src/lib` and `src/hooks`, where an undocumented export is what actually costs a
reader time.

It is **not** yet applied to `src/components`, `src/app`, `src/utils`,
`src/types`, `src/features`, `src/store` or `src/providers`. Component contracts
are largely expressed by their props types, and Next route files export
framework-required symbols such as `default` and `metadata`, where prose adds
little. If you want to widen the rule, do it one directory at a time and document
that directory in the same change — turning it on everywhere at once produces
hundreds of errors and teaches people to suppress it rather than write docs.

So: add a JSDoc block when you export a function or class from `src/lib` or
`src/hooks`. Elsewhere it is welcome but not enforced.

**Secret Detection**:
We use `gitleaks` to prevent committing secrets to the repository. The pre-commit hook will automatically scan staged files for sensitive information like API keys and private keys. If a secret is detected, the commit will be blocked.

If you need to commit a file that contains a value that is being flagged as a secret, but you are sure it is a false positive, you can add it to the `.secrets.baseline` file.

**Prettier config** (`.prettierrc` or `prettier.config.js`):

- Single quotes for strings
- 2-space indentation
- Trailing commas in multi-line structures
- 100-character line length limit

**TypeScript rules**:

- Prefer `interface` over `type` for object shapes
- Always type function return values explicitly for exported functions
- Avoid `any` — use `unknown` and narrow with type guards instead
- Use `const` assertions (`as const`) for literal tuples and objects

**React-specific rules**:

- One component per file
- Prefer named exports over default exports for components
- Use `React.FC<Props>` or explicit return type annotations
- Extract complex logic into custom hooks rather than inline in components

### Naming Conventions

- **Components**: PascalCase (`PropertyCard.tsx`)
- **Files**: kebab-case for utilities (`property-utils.ts`)
- **Variables**: camelCase (`propertyData`)
- **Constants**: UPPER_SNAKE_CASE (`API_BASE_URL`)
- **Types**: PascalCase (`PropertyType`)

### Component Guidelines

```tsx
// Good component example
interface PropertyCardProps {
  property: Property;
  onPurchase?: (property: Property) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onPurchase,
}) => {
  return <div className="property-card">{/* Component content */}</div>;
};

export default PropertyCard;
```

### Git Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc.)
- `refactor:` Code refactoring
- `test:` Adding or updating tests
- `chore:` Build process or dependency changes

Examples:

```
feat: add property search functionality
fix: resolve wallet connection issue
docs: update API documentation
test: add unit tests for property service
```

This format is enforced locally by a Husky `commit-msg` hook running `commitlint`
(configured in `commitlint.config.js`) — a commit that doesn't match the
Conventional Commits format will be rejected before it's created. This is
also what powers the automated Release Please changelog described below.

## 🧪 Testing

### Test Types

- **Unit Tests**: Test individual functions and components
- **Integration Tests**: Test component interactions
- **E2E Tests**: Test user workflows
- **Visual Tests**: Test UI consistency

### Writing Tests

```tsx
// Example unit test
import { render, screen } from "@testing-library/react";
import { PropertyCard } from "./PropertyCard";

describe("PropertyCard", () => {
  const mockProperty = {
    id: "1",
    name: "Test Property",
    price: "100000",
    // ... other properties
  };

  it("renders property information correctly", () => {
    render(<PropertyCard property={mockProperty} />);

    expect(screen.getByText("Test Property")).toBeInTheDocument();
    expect(screen.getByText("$100,000")).toBeInTheDocument();
  });
});
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

### Test runners: Jest vs. Vitest

**Jest** (`jest.config.cjs`) is the authoritative runner for unit and
integration tests (`npm test`), matching CI. **Vitest**
(`vitest.config.ts`) is scoped to a single, separate purpose: running
Storybook's story tests via `@storybook/addon-vitest`, via:

```bash
npm run test:storybook
```

Don't add general unit tests to `vitest.config.ts` — those belong in the
Jest suite.

### Pre-PR Validation Checklist

Run the checks that match the files you changed before opening a pull request:

```bash
# 1. Lint the repository (also applies the package.json sort check)
npm run lint

# 2. Run TypeScript without emitting files
npm run typecheck

# 3. Run the Jest unit/integration suite
npm run test:ci

# 4. Build the production application (runs typecheck first)
npm run build

# 5. Run browser end-to-end tests when your change affects user workflows
npm run test:e2e

# 6. Optional: enforce bundle/performance budgets after a successful build
npm run perf:budgets
```

The Playwright configuration manages its test web server. If browser binaries are
not installed on your machine, install them once with `npx playwright install`.
For a focused Jest test, use `npx jest path/to/test-file.test.ts`; for interactive
watch mode, use `npm run test:watch`.

**Coverage requirements**: PRs must not decrease overall coverage below the current threshold. Check the current threshold in `jest.config.js` under `coverageThreshold`.

**Running a single test file**:

```bash
npx jest src/hooks/useTransaction.test.ts
```

**Debugging a failing test**:

```bash
npx jest --verbose --no-coverage src/path/to/test.ts
```

## 🎨 Design System

### Component Library

We use a consistent design system based on:

- **Tailwind CSS** for styling
- **Headless UI** for accessible components
- **Lucide React** for icons
- **Custom design tokens** for consistency

### Design Guidelines

- Follow the established color palette
- Use consistent spacing and typography
- Ensure accessibility (WCAG 2.1 AA)
- Test on multiple screen sizes
- Use semantic HTML elements

## 🌐 Web3 Development

### Adding a New Wallet Connector

PropChain uses lazy-loaded wallet connector modules to keep the initial bundle small (~178 KB savings). To add support for a new wallet (e.g. Trust Wallet, Rainbow, Phantom), follow this step-by-step guide.

#### Step 1: Create the connector module

Create `src/lib/walletConnectors/<walletname>.ts`. Every connector must export two functions:

```typescript
// src/lib/walletConnectors/<walletname>.ts

export interface WalletNameConnectorResult {
  address: string; // 0x-prefixed hex address
  chainId: number; // decimal chain ID
}

/** Connect to the wallet. Must throw descriptive user-facing errors. */
export const connectWalletNameWallet =
  async (): Promise<WalletNameConnectorResult> => {
    // 1. DETECTION — check if the wallet is available
    // 2. CONNECTION — request accounts via the provider
    // 3. VALIDATION — verify the returned address and chainId
    // 4. RETURN the result
  };

/** Synchronous check: is the wallet installed and ready? */
export const isWalletNameAvailable = (): boolean => {
  // Return true only if the provider object is present and the wallet flag is set
};
```

#### Step 2: Detection

Before attempting connection, verify the wallet provider is present:

- **Injected wallets** (MetaMask, Coinbase, Rainbow): check `window.ethereum` and the wallet-specific flag (`isMetaMask`, `isCoinbaseWallet`, `isRainbow`).
- **Mobile / deep-link wallets** (Trust Wallet, Phantom): check `window.ethereum` or the wallet's own injected namespace.
- **QR-code wallets** (WalletConnect): check that the required environment variable (`NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID`) is configured.

Throw a descriptive error if the wallet is not found:

```typescript
if (!window.ethereum?.isWalletName) {
  throw new Error(
    "WalletName is not installed. Please install the WalletName extension or app to continue.",
  );
}
```

#### Step 3: Validation

Always validate the response from the wallet before returning:

```typescript
const accounts = await provider.request({ method: "eth_requestAccounts" });

// Validate the response shape
if (!Array.isArray(accounts) || accounts.length === 0) {
  throw new Error("No accounts returned from WalletName");
}

const address = accounts[0];
if (typeof address !== "string" || !address.startsWith("0x")) {
  throw new Error("Invalid account address received from WalletName");
}

const chainIdHex = await provider.request({ method: "eth_chainId" });
if (typeof chainIdHex !== "string") {
  throw new Error("Invalid chain ID received from WalletName");
}
```

#### Step 4: Error messages

All errors thrown by the connector MUST be user-friendly. Handle these standard cases:

| Error code       | Meaning                   | User-facing message                                                  |
| ---------------- | ------------------------- | -------------------------------------------------------------------- |
| `4001`           | User rejected the request | `"You rejected the connection request. Please try again."`           |
| `-32002`         | Request already pending   | `"Connection request is already pending. Please check your wallet."` |
| Provider missing | Wallet not installed      | `"<WalletName> is not installed. Please install the extension."`     |
| Network error    | RPC timeout or offline    | `"Network error. Please check your connection and try again."`       |

Use `getErrorCode(error)` from `@/utils/typeGuards` to safely extract numeric error codes.

#### Step 5: Register the connector

1. **Add to `useWalletConnector.ts`**: Import the new connector and add a case for it in the `connectWallet` function.
2. **Add to `WalletModal.tsx`**: Add a button/option for the new wallet in the wallet selection UI.
3. **Add tests**: Create a test file under `src/lib/walletConnectors/__tests__/` that mocks the provider and covers connection, rejection, and missing-provider scenarios.
4. **Update this guide**: Add the new connector to the table in `src/lib/walletConnectors/README.md`.

#### Template connector

A minimal starting point is available at `src/lib/walletConnectors/README.md#adding-new-wallets`.

### Wallet Integration

When working with Web3 features:

- Test with multiple wallet providers
- Handle connection errors gracefully
- Provide clear user feedback
- Support multiple networks
- Implement proper error boundaries

### Smart Contract Interaction

- Use type-safe contract interfaces
- Handle transaction states properly
- Provide gas estimates
- Implement transaction monitoring
- Handle network switching

## 📦 Package Management

### Adding Dependencies

Before adding new dependencies:

1. Check if existing dependencies can solve the problem
2. Prefer smaller, focused packages
3. Check for security vulnerabilities
4. Update documentation if needed

```bash
# Install production dependency
npm install package-name

# Install development dependency
npm install --save-dev package-name

# Install exact version
npm install package-name@1.2.3
```

## 🚀 Deployment

### Pre-deployment Checklist

- [ ] All tests pass
- [ ] Build completes successfully
- [ ] Environment variables are configured
- [ ] Performance budgets are met
- [ ] Accessibility checks pass
- [ ] Security scans are clean

### Build Process

```bash
# Build for production
npm run build

# Analyze bundle size
npm run build:analyze

# Start production server
npx next start
```

## 🤝 Community Guidelines

### Code of Conduct

We are committed to providing a welcoming and inclusive environment. Please read our [Code of Conduct](./CODE_OF_CONDUCT.md) and follow it in all interactions.

### Getting Help

- **GitHub Issues**: For bug reports and feature requests
- **Discussions**: For general questions and ideas
- **Email**: frontend@propchain.io for private matters

### Recognition

Contributors are recognized in:

- README.md contributors section
- Release notes
- Annual contributor highlights
- Special contributor badges

## 📋 Review Process

### Pull Request Review

All PRs go through the following review process:

1. **Automated Checks**: CI/CD pipeline validation
2. **Code Review**: Maintainer review for code quality
3. **Design Review**: UI/UX review for frontend changes
4. **Testing Review**: Test coverage and quality check
5. **Documentation Review**: Documentation updates

### PR Review Checklist

When reviewing a PR, maintainers check:

- [ ] Code follows the project's style guide and naming conventions
- [ ] New logic is covered by unit or integration tests
- [ ] No `console.log` or debug statements left in production code
- [ ] Accessibility requirements are met (WCAG 2.1 AA)
- [ ] No new `any` types introduced without justification
- [ ] Breaking changes are documented and versioned appropriately
- [ ] Environment variables are documented in `.env.example`
- [ ] PR description links to the relevant issue(s)

### Responding to Review Feedback

- Address each comment with either a code change or a reply explaining why no change is needed
- Mark resolved threads as resolved after addressing them
- Request a re-review once all feedback has been addressed
- Avoid force-pushing after a review has started — use new commits instead

### Merge Requirements

- All tests must pass
- Code coverage must not decrease
- No breaking changes without proper version bump
- Documentation must be updated
- At least one maintainer approval

## 🚀 Release Process

PropChain Frontend uses [Release Please](https://github.com/googleapis/release-please) for automated releases based on Conventional Commits.

### How Releases Work

1. Commits to `main` following the Conventional Commits spec are automatically parsed
2. Release Please opens a release PR that bumps the version and updates `CHANGELOG.md`
3. Merging the release PR triggers a GitHub Actions workflow that:
   - Creates a Git tag (e.g. `v1.2.0`)
   - Publishes a GitHub Release with auto-generated release notes
   - Deploys to the production environment

### Version Bumping Rules

| Commit type                           | Version bump    |
| ------------------------------------- | --------------- |
| `fix:`                                | Patch (`1.0.x`) |
| `feat:`                               | Minor (`1.x.0`) |
| `feat!:` or `BREAKING CHANGE:` footer | Major (`x.0.0`) |

### Hotfix Process

For urgent production fixes:

```bash
# 1. Branch from the latest release tag
git checkout -b hotfix/v1.2.1 v1.2.0

# 2. Apply the fix and commit with conventional format
git commit -m "fix: resolve critical wallet connection crash"

# 3. Open a PR targeting main (and cherry-pick to release branch if needed)
```

## 🎉 Recognition & Rewards

### Contributor Benefits

- **GitHub Contributors** recognition
- **Early access** to new features
- **Special Discord** role and channel access
- **PropChain merchandise** for significant contributions
- **Speaking opportunities** at community events

### Contributor Tiers

- **Contributor**: 1+ merged PRs
- **Active Contributor**: 5+ merged PRs
- **Core Contributor**: 20+ merged PRs
- **Maintainer**: Trusted team member with merge access

## 📞 Contact

### Get in Touch

- **GitHub Issues**: [Create an issue](https://github.com/MettaChain/PropChain-FrontEnd/issues)
- **GitHub Discussions**: [Start a discussion](https://github.com/MettaChain/PropChain-FrontEnd/discussions)
- **Email**: frontend@propchain.io
- **Discord**: [Join our community](https://discord.gg/propchain)

### Office Hours

Join our weekly contributor office hours:

- **When**: Every Thursday, 2:00 PM - 4:00 PM UTC
- **Where**: Discord voice channel
- **What**: Get help with contributions, ask questions, meet the team

---

## 🙏 Thank You

Thank you for contributing to PropChain Frontend! Your contributions help make decentralized real estate accessible to everyone.

Every contribution, no matter how small, makes a difference. We appreciate your time and effort in improving our platform.

**Happy coding! 🚀**

---

<div align="center">

Made with ❤️ by the PropChain Team

</div>

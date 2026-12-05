
# LifeSync - Project Instructions

## 1. Project Overview
LifeSync is a responsive personal productivity and wellness dashboard with an AI-powered personal assistant.

The application will help users manage daily activities, monitor wellness goals, track productivity, and receive personalized insights.

## 2. Technology Stack
- HTML5
- CSS3
- Vanilla JavaScript
- Browser Local Storage
- AI API integration in a future phase

Do not use React, Vue, Angular, TypeScript, or backend frameworks unless explicitly approved.

## 3. Coding Principles
- Write beginner-friendly, readable code.
- Use meaningful variable and function names.
- Follow separation of concerns.
- Avoid unnecessary complexity.
- Avoid duplicated code.
- Use reusable functions and CSS components.
- Prefer semantic HTML.
- Use modern JavaScript features when appropriate.

## 4. Learning Requirements
The developer is learning frontend development.

For every implementation:
- Explain the architecture and logic.
- Explain important HTML elements.
- Explain CSS selectors, properties, layouts, and responsive behavior.
- Explain JavaScript functions, variables, events, and DOM manipulation.
- Explain why a particular approach was chosen.
- Highlight important concepts and best practices.

Do not simply generate code without explanation.

## 5. Development Rules
- Work on one feature at a time.
- Inspect existing files before modifying them.
- Never rewrite the entire project unnecessarily.
- Preserve existing working functionality.
- Do not introduce dependencies without approval.
- Keep HTML, CSS, and JavaScript organized.
- Test changes before declaring a feature complete.
- Do not leave unfinished placeholder functionality without explaining it.

## 6. Responsive Design
The application must support:
- Desktop
- Laptop
- Tablet
- Mobile

Use CSS Grid, Flexbox, responsive units, and media queries appropriately.

## 7. Data Management
- Use Local Storage for initial persistence.
- Validate user input.
- Handle missing or invalid stored data.
- Keep data structures consistent.
- Do not store sensitive health information unnecessarily.

## 8. AI Assistant
The future AI assistant should:
- Use user-provided information and application data.
- Provide contextual productivity and wellness insights.
- Avoid unsupported medical claims.
- Respect user privacy.
- Never expose API keys in frontend code.
- Use a secure backend for future AI API integration.

## 9. Git Workflow
- Make small, meaningful changes.
- Recommend descriptive commit messages.
- Do not commit automatically.
- Never overwrite or discard existing work without approval.

## 10. Before Completing a Task
Always report:
1. Files created or modified.
2. What was implemented.
3. Important technical decisions.
4. Tests performed.
5. Known issues or remaining work.
6. Suggested Git commit message.


## 11. Screen Time Architecture

LifeSync will eventually support four platforms in this order:

1. Browser
2. Android
3. Windows
4. macOS

### Browser Implementation
- Track active usage of the LifeSync website only.
- Do not claim to measure total device-wide screen time.
- Account for browser tab visibility and idle time.
- Handle multiple tabs carefully to avoid double-counting.
- Persist daily usage data.
- Handle browser refreshes and session restoration.

### Provider Architecture
- Use a common Screen Time provider contract.
- Keep platform-specific tracking logic separate.
- Normalize usage data before sending it to the dashboard.
- Keep the dashboard independent of platform-specific APIs.
- Expose provider availability and permission status.

### Future Native Integrations
- Android: UsageStatsManager with explicit Usage Access.
- Windows: Native foreground application tracking.
- macOS: Native application activity tracking using supported APIs.
- Respect platform restrictions and user permissions.
- Never pretend browser APIs provide device-wide usage information.

### Privacy
- Explain what data is collected.
- Obtain user consent before collecting activity data.
- Allow users to disable tracking and delete their history.
- Avoid collecting unnecessary application or personal information.

# CLAUDE.md

This file provides guidance to AI assistants (Claude and others) working in this repository.

## Repository Status

This repository was initialized on 2026-02-21. It is currently empty and awaiting project setup. This CLAUDE.md will be updated as the project evolves.

## Branch Conventions

- Development branches follow the pattern: `claude/<session-id>`
- The default branch is `master`
- Always develop on the designated feature branch and push there

## Git Workflow

1. Develop changes on the assigned feature branch
2. Write clear, descriptive commit messages in the imperative mood (e.g., "Add user authentication", not "Added user authentication")
3. Push with tracking: `git push -u origin <branch-name>`
4. Never force-push without explicit instruction

## General Conventions (to be expanded as project grows)

### Code Style
- Prefer clarity over cleverness
- Keep functions small and focused on a single responsibility
- Avoid over-engineering; solve the current problem, not hypothetical future ones
- Delete unused code rather than commenting it out

### Documentation
- Update this CLAUDE.md whenever significant architectural decisions are made
- Document the "why" behind non-obvious decisions, not the "what"

### Testing
- Write tests for new functionality
- Ensure existing tests pass before committing

### Security
- Never commit secrets, credentials, or API keys
- Validate all external input at system boundaries
- Avoid introducing common vulnerabilities (XSS, SQL injection, command injection, etc.)

## Getting Started

Once the project is set up, this section will include:
- How to install dependencies
- How to run the development server
- How to run tests
- How to build for production

## Project Structure

To be defined when the project is initialized. Typical structure will be documented here, including:
- Source directories
- Configuration files
- Test locations
- Build output

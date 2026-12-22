# My Little Haven 🌷

**Your little corner of the world to journal, connect, reflect and grow.**

My Little Haven is a privacy-focused personal social and journaling platform concept. It explores how people can document everyday moments, express their thoughts and connect with chosen people without feeling pressured to share everything publicly.

## The idea

Traditional social platforms are often built around broad visibility. My Little Haven explores a more personal alternative: one space for journaling, memory sharing and meaningful connections, with visibility choices built into the experience.

## Features

- **Personal journaling:** Create entries and choose whether to keep them personal or share them.
- **Media sharing:** Share photos, videos and files with available visibility controls.
- **Stories:** Share moments with an intended audience.
- **Private conversations:** Message invited connections and exchange GIFs.
- **Invitation codes:** Invite people into a more intentional circle.
- **Letters:** Write personal letters in a dedicated space.
- **About Me:** Answer guided questions and choose what to share.
- **Daily inspiration:** Discover and save daily quotes.
- **Goals and rewards:** Complete daily activities and earn in-app rewards.
- **AI companion:** Explore an AI-assisted conversational experience.

## Technology

- React, TypeScript and Vite
- Tailwind CSS
- Supabase authentication, database and storage integration
- Supabase Edge Functions for selected backend capabilities

Check the source and project configuration for exact dependencies and environment setup.

## Getting started

1. Clone this repository.
2. Install dependencies: `npm install`
3. Configure required environment variables in a local `.env` file.
4. Start the development server: `npm run dev`

Never commit `.env` files, API keys, service-role keys or other secrets. Use a safe `.env.example` containing placeholder values only.

## Privacy and security note

Privacy is a core product goal, but interface controls alone do not guarantee secure access. Before using real personal data or inviting real users, review and test Supabase Row Level Security policies, profile visibility, invitation acceptance, conversation membership, storage permissions, signed media access, account deletion and recovery.

This is a developing application and portfolio project. It should not be considered independently security-audited or production-ready.

## Project story

The concept was developed independently and turned into a web application with the help of AI-assisted development tools, including Lovable. The project explores product ideation, feature planning, interface prototyping and the practical challenges of building a privacy-oriented social experience.

## Future improvements

- Strengthen and independently verify access-control policies.
- Improve onboarding and sharing-permission explanations.
- Clarify invitation acceptance and connection management.
- Test journal, story, media and chat permissions across multiple accounts.
- Improve accessibility, mobile responsiveness and error handling.
- Gather user feedback and conduct usability testing.

## Vision

**Your space. Your people. Your rules.**

My Little Haven aims to create a calmer, more personal corner of the internet where people can express themselves, preserve memories and build meaningful connections with greater control over their digital space.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://private-bloom-diary.lovable.app

# CineGrid

A personal movie and series tracking application with analytics dashboard. Built with Next.js 16, Supabase, and the TMDB API.

## Features

- Track watched movies and TV series, with ratings and favorites
- Favorites carousel in a 3D solar system drawn in ASCII, which reacts to the pointer, the carousel and scrolling
- Year map: every day is a dot, and the lit ones had a screening
- Top genres that filter the log, plus search, sorting, and poster or index views
- "Pick one for me" chooses a title from whatever is filtered
- Save any title as a 1080 x 1920 poster
- Shortcuts: `/` to search, left and right arrows to step through titles

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: Supabase (its library loads only when the owner signs in)
- **Styling**: Tailwind CSS 4
- **Scenery**: ASCII drawn once on a canvas by `lib/glyphs.ts`, and brought to life by three.js in `lib/scene.ts`. three.js loads after the page is usable, and is skipped on low-end devices or when reduced motion is set

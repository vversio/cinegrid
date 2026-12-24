# CineGrid

A personal movie and series tracking application with analytics dashboard. Built with Next.js 16, Supabase, and the TMDB API.

## Features

- Track watched movies and TV series, with ratings and favorites
- Every poster is drawn in the browser as ASCII or halftone dots, in heat colors or the original ones
- Opening poster with your favorites as points on an orbit
- Day map: every day of the year is a dot, and the filled ones had a screening
- Top genres that filter the log, plus search, sorting, and poster or index views
- "Pick one for me" chooses a title from whatever is filtered
- Save any title as a 1080 x 1920 poster, or copy its ASCII art as text
- Shortcuts: `/` to search, left and right arrows to step through titles

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: Supabase (its library loads only when the owner signs in)
- **Styling**: Tailwind CSS 4
- **Pictures**: a small canvas renderer in `lib/glyphs.ts`, no image or animation libraries

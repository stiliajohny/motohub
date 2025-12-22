# MotoHub - Motorcycle Catalog

A comprehensive motorcycle catalog platform showcasing motorcycles from around the world, organized by country and manufacturer. An interactive Next.js application for browsing and exploring the complete motorcycle database.

## Features

- Comprehensive motorcycle database organized by country and manufacturer
- Interactive Mermaid diagram visualization
- Interactive zoom and pan navigation
- Mouse wheel zoom support
- Touch pinch zoom support (mobile)
- Drag to pan
- Fit to screen and reset view controls

## Getting Started

### Installation

Install dependencies:

```bash
npm install
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building

Build for production:

```bash
npm run build
```

Start production server:

```bash
npm start
```

## Project Structure

- `app/` - Next.js App Router directory
  - `page.tsx` - Main page component that loads the Mermaid file
  - `layout.tsx` - Root layout
  - `globals.css` - Global styles
  - `components/` - React components
    - `MermaidViewer.tsx` - Interactive Mermaid viewer with zoom/pan
- `public/` - Static files
  - `motorbikes.mmd` - Mermaid diagram file with motorcycle catalog
  - `logo.png` - MotoHub platform logo

## Usage

Place your Mermaid diagram file in the `public/` directory and update `app/page.tsx` to load it. The viewer supports:

- **Drag**: Click and drag to pan around the diagram
- **Mouse Wheel**: Scroll to zoom in/out
- **Touch Pinch**: Pinch to zoom on touch devices
- **Fit Button**: Automatically fit the diagram to the screen
- **Reset Button**: Reset zoom and position to initial state

## Technologies

- Next.js 14 (App Router)
- React 18
- Mermaid.js 11
- TypeScript


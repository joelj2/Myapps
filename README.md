# JoApps

A minimal, fast, all-in-one portal for your open-source web apps.

## Features

- **Minimal & Fast**: Pure HTML, CSS, and vanilla JavaScript — zero build steps, zero dependencies.
- **Instant Search & Filtering**: Filter by category or search by name, description, or tag (`/` or `⌘K`).
- **Pin Favorites**: Star apps to pin them to the top (saved in `localStorage`).
- **Light & Dark Mode**: Automatic system detection with manual toggle.

## Adding Your Apps

Open `apps.js` and edit the `APPS` array:

```js
{
  id: "my-app",
  name: "My App",
  description: "Short one-line description of what it does.",
  url: "https://myapp.example.com",
  repo: "https://github.com/username/my-app",
  category: "Utilities",
  tags: ["MIT", "Local-first"],
  icon: "⚡",
  status: "live" // "live" | "beta" | "wip"
}
```

## Running Locally

You can open `index.html` directly in your browser or serve it with any static server:

```bash
python3 -m http.server 8080
```
# Myapps
